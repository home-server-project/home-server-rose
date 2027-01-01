/*
 * Copyright (C) 2026 Home Server Project
 * SPDX-License-Identifier: LGPL-2.1-or-later
 */
import cockpit from "cockpit";

import { getActivePayload, PayloadsClient } from "./payloads.js";

const DBUS_PROPERTIES = "org.freedesktop.DBus.Properties";
const PAYLOAD_INTERFACE = "org.fedoraproject.Anaconda.Modules.Payloads.Payload";
const SOURCE_INTERFACE = "org.fedoraproject.Anaconda.Modules.Payloads.Source";
const BOOTC_INTERFACE = "org.fedoraproject.Anaconda.Modules.Payloads.Source.Bootc";

export const ROSE_IMAGE_REFS = {
    standard: "ghcr.io/home-server-project/home-server-rose:10",
    hci: "ghcr.io/home-server-project/home-server-rose-hci:10",
    "standard-v2": "ghcr.io/home-server-project/home-server-rose:10-v2",
    "hci-v2": "ghcr.io/home-server-project/home-server-rose-hci:10-v2",
};

const imageFor = edition => {
    if (!Object.hasOwn(ROSE_IMAGE_REFS, edition)) {
        throw new Error("Unknown Rose edition");
    }
    return ROSE_IMAGE_REFS[edition];
};

const MANIFEST_ACCEPT = [
    "application/vnd.oci.image.index.v1+json",
    "application/vnd.oci.image.manifest.v1+json",
    "application/vnd.docker.distribution.manifest.list.v2+json",
    "application/vnd.docker.distribution.manifest.v2+json",
].join(", ");

const getClient = () => {
    const client = PayloadsClient.instance?.client;
    if (!client) {
        throw new Error("Anaconda payload service is not available");
    }
    return client;
};

const getProperty = async (client, objectPath, interfaceName, propertyName) => {
    const result = await client.call(
        objectPath,
        DBUS_PROPERTIES,
        "Get",
        [interfaceName, propertyName]
    );
    return result[0].v;
};

const findBootcSource = async (client) => {
    const activePayload = await getActivePayload();
    const sources = await getProperty(client, activePayload, PAYLOAD_INTERFACE, "Sources");

    for (const source of sources) {
        const sourceType = await getProperty(client, source, SOURCE_INTERFACE, "Type");
        if (sourceType === "BOOTC") {
            return source;
        }
    }

    throw new Error("Active Anaconda payload has no BOOTC source");
};

export const checkRoseEditionAvailable = async (edition) => {
    const [repository, tag] = imageFor(edition).slice("ghcr.io/".length).split(":");

    const tokenUrl = "https://ghcr.io/token?service=ghcr.io&scope=" +
        encodeURIComponent("repository:" + repository + ":pull");

    let token;
    try {
        const tokenResponse = await cockpit.spawn([
            "curl",
            "--silent",
            "--show-error",
            "--fail",
            "--connect-timeout", "5",
            "--max-time", "10",
            tokenUrl,
        ], { err: "message" });
        token = JSON.parse(tokenResponse).token;
    } catch (error) {
        throw new Error("Unable to get anonymous GHCR pull access for the selected image");
    }

    if (!token) {
        throw new Error("Selected Rose image is not available for anonymous pull");
    }

    let status;
    try {
        status = await cockpit.spawn([
            "curl",
            "--silent",
            "--show-error",
            "--output", "/dev/null",
            "--write-out", "%{http_code}",
            "--head",
            "--connect-timeout", "5",
            "--max-time", "10",
            "--header", "Authorization: Bearer " + token,
            "--header", "Accept: " + MANIFEST_ACCEPT,
            "https://ghcr.io/v2/" + repository + "/manifests/" + tag,
        ], { err: "message" });
    } catch (error) {
        throw new Error("Unable to reach the selected Rose image on GHCR");
    }

    const httpStatus = status.trim();
    if (httpStatus === "200") {
        return true;
    }
    if (httpStatus === "401" || httpStatus === "403") {
        throw new Error("Selected Rose image is not public");
    }
    if (httpStatus === "404") {
        throw new Error("Selected Rose stable image was not found");
    }

    throw new Error("Selected Rose image is unavailable on GHCR");
};

export const setRoseEdition = async (edition) => {
    const targetImgRef = imageFor(edition);

    const client = getClient();
    const bootcSource = await findBootcSource(client);
    const current = await getProperty(client, bootcSource, BOOTC_INTERFACE, "Configuration");

    const sourceImgRef = "registry:" + targetImgRef;
    const configuration = {
        stateroot: cockpit.variant("s", current.stateroot?.v || ""),
        sourceImgRef: cockpit.variant("s", sourceImgRef),
        targetImgRef: cockpit.variant("s", targetImgRef),
    };

    await client.call(
        bootcSource,
        DBUS_PROPERTIES,
        "Set",
        [
            BOOTC_INTERFACE,
            "Configuration",
            cockpit.variant("a{sv}", configuration),
        ]
    );

    return targetImgRef;
};
