<p align="center">
  <img src="https://raw.githubusercontent.com/home-server-project/.github/main/logo/banner-download.png" alt="Home Server Project — Download, Install, Deploy">
</p>

# Home Server Rose

[![stable](https://img.shields.io/github/actions/workflow/status/home-server-project/home-server-rose/build.yml?branch=main&label=stable)](https://github.com/home-server-project/home-server-rose/actions/workflows/build.yml)
[![testing](https://img.shields.io/github/actions/workflow/status/home-server-project/home-server-rose/build-testing.yml?branch=testing&label=testing)](https://github.com/home-server-project/home-server-rose/actions/workflows/build-testing.yml)

> [!CAUTION]
> **This project is in active development. Do not use these images on a production or real home server yet.**
>
> VM testing is welcome. Bare-metal and production-readiness testing will come later.

Home Server Rose is an independent Home Server Project **bootc** server image built on [Home Server Base 10](https://github.com/home-server-project/home-server-base-10), with a focused home-server tooling and configuration layer added on top.

## Install Rose in a VM

The [online installer](installer/README.md) downloads a stable Rose or Rose HCI image from GitHub Container Registry. Use a disposable x86-64 VM with Internet access and a blank virtual disk. **Use entire disk erases the selected disk.**

1. Download the ISO and checksum from a successful [ISO workflow run](https://github.com/home-server-project/home-server-rose/actions/workflows/iso.yml) and [verify the download](installer/README.md#verify-and-boot).
2. Boot the ISO, configure networking and select the edition and CPU baseline from the table below. Choose HCI if Rose will host virtual machines.
3. Select the installation disk and create your own administrator username and passphrase. Check the account and disk on the review screen before installing.
4. Eject the ISO, reboot and sign in at the console with the credentials you chose.

## Foundation

Rose uses the following image chain:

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

AlmaLinux provides the upstream Enterprise Linux kernel and core operating-system packages. Home Server Base 10 owns the shared AlmaLinux 10 Minimal Plus bootc foundation and generic base behavior. Rose owns the home-server-specific tooling, configuration, health checks and release policy.

Home Server Rose is an independent community project and is not affiliated with or endorsed by the AlmaLinux OS Foundation.

## Other Home Server Project OS

Prefer a Fedora CoreOS / Universal Blue uCore foundation with a **newer LTS kernel**? See [Home Server Gina](https://github.com/home-server-project/home-server-gina).

- **Rose** — Home Server Base 10 / AlmaLinux 10 Enterprise Linux foundation
- **Gina** — Fedora CoreOS + Universal Blue uCore LTS foundation

## Images

| Variant | CPU baseline | Stable image | Purpose |
|---|---|---|---|
| Home Server Rose | x86-64-v3 | `ghcr.io/home-server-project/home-server-rose:10` | Full home-server host without virtualization stack |
| Home Server Rose | x86-64-v2 | `ghcr.io/home-server-project/home-server-rose:10-v2` | Compatibility CPU baseline of the same product |
| Home Server Rose HCI | x86-64-v3 | `ghcr.io/home-server-project/home-server-rose-hci:10` | Same host plus KVM/QEMU/libvirt and VM-management tooling |
| Home Server Rose HCI | x86-64-v2 | `ghcr.io/home-server-project/home-server-rose-hci:10-v2` | Compatibility CPU baseline of the HCI product |

### Release channels

| Channel | Moving tag | Source branch | Schedule |
|---|---|---|---|
| Stable | `:10` / `:10-v2` | `main` | Friday 15:30 UTC |
| Testing | `:testing` / `:testing-v2` | `testing` | Daily 14:30 UTC |

Testing is the daily canary for the current Home Server Base and Rose package set. Stable performs its own complete validation before publication and does not depend on the status of a particular Testing workflow run.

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

## Administrative access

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

## Upstream and references

- [Home Server Base 10](https://github.com/home-server-project/home-server-base-10)
- [AlmaLinux OS](https://almalinux.org/)
- [AlmaLinux bootc-images](https://github.com/AlmaLinux/bootc-images)
- [bootc](https://github.com/bootc-dev/bootc)
- [Home Server Gina](https://github.com/home-server-project/home-server-gina)
- [Home Server Packages](https://github.com/home-server-project/packages)
- [uBlue Brew](https://github.com/ublue-os/brew)
- [Homebrew](https://brew.sh/)
- [Home Server Project](https://github.com/home-server-project)

See [`UPSTREAM.md`](UPSTREAM.md) for detailed upstream attribution and relationship information.

## License

Apache-2.0. Third-party software included in the images retains its own upstream license.
