# Home Server Rose online installer

One x86-64 ISO installs either stable Rose edition. The ISO boots a temporary Fedora 44 Anaconda environment and downloads the selected AlmaLinux 10 based bootc image during installation. Internet access to `ghcr.io` is required. No registry login is needed.

> [!CAUTION]
> Use a disposable VM with a blank virtual disk while Rose is in development. Leave important disks disconnected. **Use entire disk destroys existing data on the selected disk.**

## Verify and boot

Download the `Home-Server-Rose-10-x86_64` artifact from a successful [ISO workflow run](https://github.com/home-server-project/home-server-rose/actions/workflows/iso.yml). Extract the archive. From the directory containing both files, run the following on Linux.

```sh
sha256sum -c Home-Server-Rose-10-x86_64.iso.sha256
```

Continue only if the result is `OK`. Attach the ISO as the VM's optical drive and boot **Install Home Server Rose 10**.

## Choose an image

Set the language, connect Ethernet or Wi-Fi and check the time zone. If the registry check fails, check DNS and Internet connectivity, then select **Check again**.

On **Rose edition**, choose what the installed server will do. Standard Rose includes containers, storage and administration tools. HCI adds KVM, libvirt and VM management. Running Rose inside a VM does not itself require HCI.

| Edition | CPU exposed to the guest | Image and update channel |
|---|---|---|
| Rose (default) | x86-64-v3 (default) | `ghcr.io/home-server-project/home-server-rose:10` |
| Rose | x86-64-v2 | `ghcr.io/home-server-project/home-server-rose:10-v2` |
| Rose HCI | x86-64-v3 | `ghcr.io/home-server-project/home-server-rose-hci:10` |
| Rose HCI | x86-64-v2 | `ghcr.io/home-server-project/home-server-rose-hci:10-v2` |

Choose v2 if the guest CPU supports v2 but lacks v3 features. The installer checks access to the selected image. It does not test CPU compatibility. Verify the displayed image before continuing. If the manifest is unavailable, restore connectivity or check package availability and select **Try again**.

## Install and sign in

1. On **Installation method**, select the virtual disk. **Use entire disk** creates GPT partitions with a growing ext4 root (8 GiB minimum), an 896 MiB ext4 `/boot` and, on UEFI, a 128 MiB EFI partition. There is no separate home or disk swap partition. Encryption is off by default. **Manual partitioning** opens the Cockpit storage editor.
2. On **Create Account**, enter a username and enter your passphrase twice. Full name is optional. Use a valid Linux username and a strong, unique passphrase. Strength feedback is advisory. The two entries must match and cannot be empty. This account joins `wheel` and can use passwordless `sudo`. Root login stays locked.
3. Review the image, account and disk changes, then start installation. Keep the network connected until the download and installation finish.
4. Eject the ISO, reboot and sign in with the credentials you chose. There is no shared login or forced password change.

Check the account, administrator access and image after reboot.

```sh
id -un
id -nG
sudo -n id -u
sudo bootc status
```

Expect your username, membership in `wheel`, UID `0` for the sudo command and the selected registry image above.

## Build and test

Maintainers can run [Actions → ISO → Run workflow](https://github.com/home-server-project/home-server-rose/actions/workflows/iso.yml) on `main`. The [workflow](../.github/workflows/iso.yml) verifies all four stable image signatures using Rose's `cosign.pub`, builds the installer with Podman and runs image-builder in privileged mode. It uploads the ISO and checksum as a workflow artifact for 90 days. The installer resolves moving tags at install time, so the downloaded digest can change after the ISO build.

From the repository root, run the standalone Node tests or build the WebUI stage on an x86-64 Podman host.

```sh
node --test installer/tests/*.test.cjs
podman build --target webui-builder -f installer/Containerfile .
```

The [Containerfile](Containerfile) pins Anaconda WebUI 68, Cockpit helpers and the upstream npm lockfile. The builder applies [rose.patch](webui-overrides/rose.patch), runs an additional account test against the patched source and compiles the WebUI. The runtime stage adds the [Home Server Project artwork](https://github.com/home-server-project/.github/tree/main/logo), Plymouth theme and installer configuration. The platform helper fails the build if upstream boot partition defaults change.

For a full local build, use a dedicated Linux build VM with rootful Podman. Run the signature checks and Podman commands in the workflow with its environment variables and `GITHUB_WORKSPACE` set to the repository root. Use a fresh checkout because the workflow clears `output/` before building.

Before distributing an ISO, boot a fresh VM for each image in the table. Check the logo and wizard, disconnect and reconnect networking, exercise both storage paths and verify that blank usernames and mismatched passphrases block progress. Go back and change the account, confirm review shows the new name without the passphrase, then run the post-boot checks above.
