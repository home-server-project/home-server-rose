<p align="center">
  <img src="https://raw.githubusercontent.com/home-server-project/.github/main/logo/banner-download.png" alt="Home Server Project — Download, Install, Deploy">
</p>

# Home Server Rose

[![Stable build](https://github.com/home-server-project/home-server-rose/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/home-server-project/home-server-rose/actions/workflows/build.yml)
[![Testing build](https://github.com/home-server-project/home-server-rose/actions/workflows/build-testing.yml/badge.svg?branch=testing)](https://github.com/home-server-project/home-server-rose/actions/workflows/build-testing.yml)

> [!CAUTION]
> **Rose is in active development. Use a disposable virtual machine with a blank virtual disk.**
>
> Keep important disks disconnected. Rose is not ready for bare-metal or production use.

Home Server Rose is a **bootc** server image built on [Home Server Base 10](https://github.com/home-server-project/home-server-base-10). It includes tools for storage, containers, networking and UPS monitoring. Choose **Rose HCI** if the server will also host virtual machines.

## Upstream foundation

[AlmaLinux 10](https://almalinux.org/) provides the Enterprise Linux kernel and core packages. Home Server Base 10 builds the shared Minimal Plus bootc image. Rose adds the home-server tools, configuration and health checks.

```text
AlmaLinux 10
      |
      v
Home Server Base 10
      |
      v
Home Server Rose
      |
      +---- Home Server Rose HCI
             + KVM/QEMU/libvirt
             + Cockpit Machines
             + VirtUI Manager
```

Home Server Rose is an independent community project and is not affiliated with or endorsed by the AlmaLinux OS Foundation.

## Download the installer ISO

One x86-64 ISO installs either stable edition. During installation, choose an edition and the CPU features available to your VM.

| CPU baseline | Standard server | HCI (virtualization) |
| --- | --- | --- |
| x86-64-v3 (default) | Rose `:10` | Rose HCI `:10` |
| x86-64-v2 (compatibility) | Rose `:10-v2` | Rose HCI `:10-v2` |

Choose v2 if the virtual CPU supports v2 but lacks v3 features. The installer checks registry access but does not test CPU compatibility.

- [Download the ISO and checksum from GitHub Actions](https://github.com/home-server-project/home-server-rose/actions/workflows/iso.yml)

Open a successful run and download the `Home-Server-Rose-10-x86_64` artifact. [Verify the ISO](installer/README.md#verify-and-boot) before following the [installation steps](#installation).

## Other Home Server Project OS

Prefer Fedora CoreOS and Universal Blue uCore with a newer LTS kernel? See [Home Server Gina](https://github.com/home-server-project/home-server-gina).

- **Rose** — AlmaLinux 10 and Home Server Base 10, with a broader set of built-in storage and administration tools
- **Gina** — Fedora CoreOS and Universal Blue uCore LTS, with a smaller set of added host tools

## Images

Rose publishes a standard image and an HCI image for each CPU baseline.

| Variant | CPU baseline | Stable image | Purpose |
|---|---|---|---|
| Home Server Rose | x86-64-v3 | `ghcr.io/home-server-project/home-server-rose:10` | Storage, containers and administration |
| Home Server Rose | x86-64-v2 | `ghcr.io/home-server-project/home-server-rose:10-v2` | Standard server for v2 CPUs |
| Home Server Rose HCI | x86-64-v3 | `ghcr.io/home-server-project/home-server-rose-hci:10` | Standard server plus KVM, QEMU, libvirt and VM management |
| Home Server Rose HCI | x86-64-v2 | `ghcr.io/home-server-project/home-server-rose-hci:10-v2` | HCI server for v2 CPUs |

### Release channels

| Channel | Moving tag | Source branch | Build trigger |
|---|---|---|---|
| Stable | `:10` / `:10-v2` | `main` | Fridays at 15:30 UTC or manual run |
| Testing | `:testing` / `:testing-v2` | `testing` | Daily at 14:30 UTC, relevant pushes to `testing`, or manual run |

Testing checks the current Home Server Base and Rose packages daily. Stable runs its own validation before publication.

## What is included

| Area | Included |
|---|---|
| Containers | Podman, systemd Quadlets, Toolbx |
| Administration | Cockpit host integration, Homebrew, tmux, jq, rsync, pv |
| Storage / NAS | Btrfs tools, mergerfs, NFS, Samba, rclone, duperemove, SMART/NVMe/drive utilities |
| Networking | NetworkManager, firewalld, Tailscale, NetBird, WireGuard tools, common network diagnostics |
| UPS / power | NUT, UPSide, PowerTOP |
| Hardware | Intel/AMD firmware and GPU support, fwupd, sensors, common USB/PCI utilities |
| HCI only | KVM/QEMU, libvirt, Cockpit Machines, `virsh`, `virt-install`, VirtUI Manager, UEFI/TPM VM support |

UPSide and VirtUI Manager package details are maintained in [Home Server Packages](https://github.com/home-server-project/packages). Homebrew integration is supplied by [uBlue Brew](https://github.com/ublue-os/brew).

Both variants use the same general Home Server feature layer. HCI adds only the virtualization stack and tools that directly manage virtual machines.

Applications such as Jellyfin, Vaultwarden, databases, media automation, monitoring stacks and reverse proxies belong in Podman Quadlets rather than being baked into the host image.

The project deliberately does **not** include Docker/Moby, ZFS or NVIDIA support in the current scope.

## Installation

### Fresh install in a VM

[Download the installer ISO](#download-the-installer-iso) and attach it to a disposable x86-64 VM. The [online installer](installer/README.md) needs internet access to download the selected stable image from `ghcr.io`. No registry login is required.

1. Boot **Install Home Server Rose 10**, choose your language and configure networking.
2. Select the edition and CPU baseline. Running Rose inside a VM does not require HCI. Choose HCI if Rose itself will host VMs.
3. Select the blank virtual disk. **Use entire disk erases all data on the selected disk.**
4. Create an administrator account and passphrase. Review the image, account and disk before starting installation.
5. Keep the network connected until installation finishes. Eject the ISO, reboot and sign in.

Check the installed image and administrator access with these commands.

```sh
sudo bootc status
sudo -n id -u
```

The image should match your selection in the [images table](#images). The second command should print `0`.

### Administrative access

Home Server Rose follows the passwordless administrator pattern used by Fedora CoreOS/uCore. Users in the standard `wheel` group can use `sudo` without an additional password prompt.

The installer creates your account in `wheel` and locks root. There is no default username, shared password or mandatory first-login password reset.

The system uses a fixed **4 GiB zram swap device** and does not require a disk swap partition.

## Updates and health

Home Server Base 10 supplies the AlmaLinux 10 Minimal Plus parent and shared base behavior. Rose installs its additional AlmaLinux/EPEL packages and Home Server tooling during each rebuild.

Normal x86-64-v3 builds keep the latest stable upstream mergerfs EL10 RPM path. x86-64-v2 builds consume the separately built and validated `mergerfs:stable-v2` artifact from [Home Server Packages](https://github.com/home-server-project/packages). UPSide and VirtUI Manager are also consumed from verified Home Server Packages stable artifacts. uBlue Brew is resolved from its current `:latest` image to an exact verified digest for each Rose build; Homebrew then updates itself normally through `brew update`.

Critical server functionality is tested before publication. In particular:

- bootc container lint must pass
- Rose identity and Home Server Base provenance must validate
- mergerfs must complete a real FUSE mount/read/write/unmount smoke test
- the standard image must remain free of the HCI virtualization stack
- the HCI image must pass its virtualization-management health checks
- published image digests must pass Cosign signing and verification

Optional utilities may be reported as degraded without blocking an otherwise healthy OS image.

The detailed release-health contract is documented in [`docs/health-and-update-policy.md`](docs/health-and-update-policy.md).

## Image signing and releases

Successful stable builds publish both CPU baselines:

```text
:10      -> 10-YYYYMMDD-<git-sha>
:10-v2   -> 10-v2-YYYYMMDD-<git-sha>
```

Successful testing builds publish the equivalent testing channels:

```text
:testing      -> testing-YYYYMMDD-<git-sha>
:testing-v2   -> testing-v2-YYYYMMDD-<git-sha>
```

Published image digests are signed with Cosign.

Testing builds do not create GitHub Releases. A stable GitHub Release is created only after Home Server Rose and Home Server Rose HCI pass the stable release-health contract at both x86-64-v3 and x86-64-v2 CPU baselines.

GHCR immutable image history is retained separately from GitHub Releases. Testing and stable image cleanup keeps at least seven recent tagged builds and removes matching immutable image versions older than 45 days while preserving the moving channel tags.

## Issue policy

Open an issue in this repository when the problem is caused by something Home Server Rose adds or integrates, including:

- Rose build or release workflow failures
- Home Server Project configuration problems
- missing or incorrectly integrated Rose utilities
- image-signing or trust configuration failures
- incorrect normal/HCI separation

Problems reproducible in the upstream AlmaLinux package, bootc component, Cockpit component or another upstream project should be reported to the project that maintains that component.

## Architectures

Rose publishes x86-64 (amd64) images for the x86-64-v3 and x86-64-v2 CPU baselines.

## Upstream and references

<details>
<summary><strong>Project and upstream links</strong></summary>

- [Home Server Rose installer](installer/README.md)
- [Home Server Base 10](https://github.com/home-server-project/home-server-base-10)
- [AlmaLinux OS](https://almalinux.org/)
- [AlmaLinux bootc-images](https://github.com/AlmaLinux/bootc-images)
- [bootc](https://github.com/bootc-dev/bootc)
- [Home Server Gina](https://github.com/home-server-project/home-server-gina)
- [Home Server Packages](https://github.com/home-server-project/packages)
- [uBlue Brew](https://github.com/ublue-os/brew)
- [Homebrew](https://brew.sh/)
- [Home Server Project](https://github.com/home-server-project)

</details>

See [`UPSTREAM.md`](UPSTREAM.md) for detailed upstream attribution and relationship information.

## License

Apache-2.0. Third-party software included in the images retains its own upstream license. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for details.
