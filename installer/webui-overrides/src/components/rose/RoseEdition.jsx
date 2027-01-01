/*
 * Copyright (C) 2026 Home Server Project
 * SPDX-License-Identifier: LGPL-2.1-or-later
 */
import cockpit from "cockpit";

import React, { useEffect, useState } from "react";
import { Alert } from "@patternfly/react-core/dist/esm/components/Alert/index.js";
import { Button } from "@patternfly/react-core/dist/esm/components/Button/index.js";
import { Form, FormGroup } from "@patternfly/react-core/dist/esm/components/Form/index.js";
import { Radio } from "@patternfly/react-core/dist/esm/components/Radio/index.js";
import { Stack } from "@patternfly/react-core/dist/esm/layouts/Stack/index.js";

import { ROSE_IMAGE_REFS, checkRoseEditionAvailable, setRoseEdition } from "../../apis/rose-bootc.js";

const _ = cockpit.gettext;

const EDITION_STORAGE_KEY = "rose-edition";

const selectedEdition = () => {
    const savedEdition = window.sessionStorage.getItem(EDITION_STORAGE_KEY);
    return Object.hasOwn(ROSE_IMAGE_REFS, savedEdition) ? savedEdition : "standard";
};

export const selectedImage = () => ROSE_IMAGE_REFS[selectedEdition()];

const RoseEdition = ({ idPrefix, setIsFormValid }) => {
    const [edition, setEdition] = useState(selectedEdition);
    const [applying, setApplying] = useState(true);
    const [configuredRef, setConfiguredRef] = useState("");
    const [configurationError, setConfigurationError] = useState("");
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        let cancelled = false;
        setApplying(true);
        setConfigurationError("");
        setConfiguredRef("");
        setIsFormValid(false);

        checkRoseEditionAvailable(edition)
                .then(() => !cancelled && setRoseEdition(edition))
                .then(imageRef => {
                    if (!cancelled) {
                        window.sessionStorage.setItem(EDITION_STORAGE_KEY, edition);
                        setConfiguredRef(imageRef);
                        setIsFormValid(true);
                    }
                })
                .catch(error => {
                    if (!cancelled) {
                        setConfigurationError(error.message || String(error));
                        setIsFormValid(false);
                    }
                })
                .finally(() => {
                    if (!cancelled) {
                        setApplying(false);
                    }
                });

        return () => {
            cancelled = true;
        };
    }, [edition, retry, setIsFormValid]);

    return (
        <Stack hasGutter>
            <Form onSubmit={event => event.preventDefault()}>
                <FormGroup label={_("Server edition")} isStack>
                    {["standard", "hci"].map(product => (
                        <Radio
                          key={product}
                          id={idPrefix + "-" + product}
                          name="rose-edition"
                          label={product === "standard" ? "Home Server Rose" : "Home Server Rose HCI"}
                          description={product === "standard"
                              ? _("For containers, file sharing and home services.")
                              : _("Adds KVM, libvirt and tools for hosting virtual machines.")}
                          isChecked={edition.split("-")[0] === product}
                          isDisabled={applying}
                          onChange={() => setEdition(product + (edition.endsWith("-v2") ? "-v2" : ""))}
                        />
                    ))}
                </FormGroup>
                <FormGroup label={_("CPU compatibility")} isStack>
                    {["v3", "v2"].map(cpu => (
                        <Radio
                          key={cpu}
                          id={idPrefix + "-" + cpu}
                          name="rose-cpu"
                          label={"x86-64-" + cpu}
                          description={cpu === "v3"
                              ? _("Requires x86-64-v3 support on the target CPU.")
                              : _("For older CPUs or VMs that expose only x86-64-v2.")}
                          isChecked={edition.endsWith("-v2") === (cpu === "v2")}
                          isDisabled={applying}
                          onChange={() => setEdition(edition.split("-")[0] + (cpu === "v2" ? "-v2" : ""))}
                        />
                    ))}
                </FormGroup>
            </Form>

            {applying &&
                <Alert isInline isPlain title={_("Checking selected edition")} variant="info">
                    {_("Verifying anonymous access to the selected Rose image and updating the installation source.")}
                </Alert>}

            {configuredRef &&
                <Alert isInline isPlain title={_("Edition ready")} variant="success">
                    {cockpit.format(_("Installer source: $0"), configuredRef)}
                </Alert>}

            {configurationError &&
                <Alert isInline title={_("Selected Rose edition is not available")} variant="danger">
                    {configurationError}
                    <div>
                        <Button isInline variant="link" onClick={() => setRetry(value => value + 1)}>
                            {_("Try again")}
                        </Button>
                    </div>
                </Alert>}
        </Stack>
    );
};

export class EditionPage {
    constructor () {
        this.component = RoseEdition;
        this.id = "anaconda-screen-rose-edition";
        this.label = _("Rose edition");
        this.title = _("Rose edition");
    }
}
