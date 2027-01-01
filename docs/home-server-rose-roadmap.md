# Home Server Rose — Architecture and Feature Roadmap

**Status:** Implementation in development  
**Date:** 2026-09-09  
**Repository:** https://github.com/home-server-project/home-server-rose  
**Images:** `home-server-rose` and `home-server-rose-hci`

> This is the durable implementation reference for the project. Scope changes continue to follow the normal proposal -> greenlight -> execute workflow.

## 1. Goal

Build a boring, understandable AlmaLinux 10 bootc home-server operating system from AlmaLinux's **minimal-plus** content tier.

```text
AlmaLinux 10 minimal-plus
          |
          v
 Home Server Rose
          |
          | + KVM/QEMU/libvirt
          | + cockpit-machines
          | + virsh / virt-install
          | + VirtUI Manager
          | + direct VM dependencies
          v
 Home Server Rose HCI
```

The HCI image is exactly **Home Server Rose + virtualization**. It is not a separate fuller server edition.

Everything useful to a normal home server belongs on **both** images. Only virtualization and tools that directly manage virtual machines belong only on HCI.

## 2. Foundation

Use AlmaLinux 10 **minimal-plus**, not Alma's broad standard bootc image.

The custom manifest follows the proven Alma minimal-plus composition pattern and retains:

- `minimal-plus/manifest.yaml`
- `standard/autoupdates.yaml`
- `standard/system-configuration.yaml`
- `standard/persistent-journal.yaml`
- `standard/generic-growfs.yaml`

Initial boot/root filesystem: **XFS**.

Btrfs is normal supported data-filesystem tooling through `btrfs-progs`.

CPU baselines: normal AlmaLinux 10 **x86-64-v3** plus a compatibility **x86-64-v2** build. The normal channel uses Home Server Base 10 `:stable`; the compatibility channel uses `:stable-v2`.

## 3. Container model

Applications are deployed through **Podman + systemd Quadlets**.

Do not include by default:

- Docker/Moby
- docker-compose
- docker-buildx
- podman-compose

Large replaceable services such as Jellyfin, Vaultwarden, databases, media automation, monitoring stacks and reverse proxies belong in Quadlets, not in the OS image.

No rpm-ostree host-layering workflow is part of this project. Host changes belong in rebuilt bootc images.

## 4. Features on both images

### Core host

- bootc
- NetworkManager / TUI / Wi-Fi support
- firewalld
- OpenSSH
- Podman / Quadlets
- SELinux tooling
- persistent journal
- generic filesystem growth
- image signing and image trust

### Cockpit

Native host bridge/pages:

- cockpit-system
- cockpit-files
- cockpit-podman
- cockpit-storaged
- UPSide

The web-facing Cockpit service is supplied as a Podman Quadlet using `quay.io/cockpit/ws:latest`.

### UPS and power

- NUT
- NUT client
- UPSide
- PowerTOP

NUT is included but never preconfigured. UPS identity, credentials and shutdown policy remain local configuration. PowerTOP is diagnostic only; no automatic `powertop --auto-tune` policy is baked in.

### Networking and remote access

- Tailscale
- NetBird
- WireGuard tools
- ethtool
- tcpdump
- DNS tools
- traceroute
- ncat/netcat
- iperf3

Tailscale and NetBird are installed but never enrolled by the generic image.

### Storage/NAS

- XFS root support
- btrfs-progs
- mergerfs
- NFS tools
- Samba / usershares
- rclone
- duperemove
- SMART tools
- NVMe CLI
- hdparm
- USB/PCI utilities

**mergerfs is release-critical.** Normal x86-64-v3 builds keep the latest stable upstream EL10 x86_64 RPM path and verify the upstream-published SHA-256 digest. x86-64-v2 builds consume the separately built and validated `mergerfs:stable-v2` Home Server Packages artifact. Both paths run the same real FUSE mount/read/write/unmount health test before publication.

SnapRAID remains deferred. ZFS is deliberately excluded.

### Hardware and firmware

Both images target good physical-server coverage:

- AMD CPU microcode/firmware
- Intel CPU microcode
- AMD GPU firmware
- Intel GPU firmware
- Atheros/Qualcomm Wi-Fi firmware
- Broadcom brcmfmac firmware
- Intel Wi-Fi firmware
- Realtek firmware
- MediaTek/NXP/TI wireless firmware where packaged for Alma 10
- fwupd / fwupd-efi
- lm_sensors
- Realtek USB Ethernet udev rule adapted from upstream uCore

### Intel and AMD media acceleration

GPU/media support follows the project's **container-first** application model.

Host responsibilities on both images:

- Alma kernel Intel DRM/i915 and AMD amdgpu support
- Intel and AMD GPU firmware
- `/dev/dri` device availability on supported hardware
- `intel-compute-runtime` for Intel compute/OpenCL support, following the uCore reference model

The host does **not** install a dedicated VA-API media userspace stack such as `intel-media-driver`, host `libva`, or Mesa VA-API packages solely for container workloads. Media applications such as Jellyfin, Plex or HandBrake are expected to run as containers and carry the compatible VA-API/Quick Sync or Mesa userspace libraries they require while receiving the relevant `/dev/dri` devices.

CI verifies the host package/firmware contract. Real Intel/AMD hardware acceleration claims require bare-metal testing with actual application containers and `/dev/dri` passthrough.

### Administration tools

Intended on both images:

- Micro
- Superfile (`spf`)
- btop
- fastfetch
- tmux
- jq
- rsync
- pv
- PowerTOP
- NUT utilities

UPSide and Superfile are consumed as verified RPM artifacts from [Home Server Packages](https://github.com/home-server-project/packages). Rose does not build or version-manage them from upstream source.

## 5. zram / swap policy

Use Alma's `zram-generator` with a fixed **4 GiB** `/dev/zram0` swap device.

No disk swap partition is required by the project.

```ini
[zram0]
zram-size = 4096
```

## 6. HCI-only delta

HCI receives the exact same Home Server layer plus:

- cockpit-machines
- libvirt-client (`virsh`)
- libvirt-daemon-kvm
- QEMU/KVM
- virt-install
- required libvirt network/storage dependencies
- swtpm + policy
- OVMF/UEFI VM firmware
- libosinfo / osinfo-db
- VirtUI Manager
- direct noVNC/websockify/console dependencies where required

VirtUI Manager is consumed only by Home Server Rose HCI from the verified `virtui-manager:stable` artifact published by [Home Server Packages](https://github.com/home-server-project/packages). Rose no longer carries a local VirtUI RPM spec, source build, or private dependency-resolution logic.

Do not carry uBlue's Fedora-specific `ublue-os-libvirt-workarounds` package unless Alma testing proves an equivalent workaround is genuinely required. Alma's current libvirt packaging does require the equivalent sysusers declarations for `libvirt` and `libvirtdbus`; Home Server Rose HCI carries those declarations directly rather than importing the uBlue package.

## 7. Deliberately excluded

- Docker/Moby and Docker Compose/Buildx
- Podman Compose
- ZFS / ZFS akmods / Cockpit ZFS Manager
- Sanoid/Syncoid ZFS workflow
- NVIDIA drivers/toolkit/images
- RPM Fusion
- host VA-API media userspace packages installed only for container workloads
- uBlue kernel/kmod/signing machinery
- uBlue COPR repositories
- custom/LTS kernel replacement
- Distrobox
- large application services
- site-specific storage/network/UPS/application configuration

A future minimal image is not part of the current project.

## 8. Package and update policy

Preferred source order:

1. AlmaLinux BaseOS/AppStream
2. AlmaLinux CRB where required
3. EPEL 10
4. verified Home Server Packages artifacts for project-maintained third-party RPMs
5. official upstream EL10 release assets where no central package exists
6. narrowly scoped third-party repositories only when needed

Current external sources include Tailscale, NetBird, mergerfs upstream releases for the normal CPU baseline, and Home Server Packages artifacts for UPSide, Superfile, VirtUI Manager and x86-64-v2 mergerfs. RPM Fusion is not part of the image dependency chain.

### Latest by default

The normal maintenance model is:

```text
upstream release
        -> Home Server Packages build/test/promote
        -> verified :stable artifact
        -> Rose resolves exact artifact digest
        -> image build + health validation
        -> publish if critical health passes
```

Alma/EPEL packages update naturally with each rebuild. Normal x86-64-v3 mergerfs resolves the current stable upstream EL10 release on each rebuild; x86-64-v2 mergerfs follows the verified `stable-v2` channel maintained by Home Server Packages. UPSide, Superfile and VirtUI Manager follow their verified stable channels there as well.

Rose does not keep routine version pins for Home Server Packages artifacts. Their exact upstream versions, commits and dependency locks belong to Home Server Packages. Only the normal upstream mergerfs path retains a local emergency regression pin.

## 9. Health contract and release gates

Detailed policy: [`health-and-update-policy.md`](health-and-update-policy.md).

### Critical on both images

A failure blocks publication:

- bootc lint
- Podman / Quadlet integration
- NetworkManager / firewalld / SSH tooling
- SELinux and image-trust integrity
- 4 GiB zram configuration
- Btrfs userspace smoke test
- NFS/Samba core tooling
- Intel compute runtime and Intel/AMD GPU firmware host contract
- **mergerfs real FUSE mount/read/write/unmount test**
- required Cockpit host components
- UPSide RPM and Cockpit manifest
- Superfile RPM and `spf` command

The host media contract deliberately stops at kernel/device/firmware capability. Container-specific VA-API or Quick Sync userspace is validated later with real workloads rather than being required in the host image.

The mergerfs check is intentionally release-critical because storage-pool failure can remove application access to media/data even when the OS itself still boots.

### Critical HCI-only

- KVM/QEMU/libvirt packages and binaries
- cockpit-machines
- virsh / virt-install
- swtpm / VM firmware
- VirtUI Manager RPM and CLI entry points

Home Server Packages validates VirtUI's package internals and private Python dependency closure. Rose validates only the HCI integration contract.

### Optional/degraded

Failures in non-runtime tools such as Micro, btop, PowerTOP, NUT UI/tooling, Tailscale/NetBird and similar helpers are clearly reported as degraded but do not automatically block an otherwise healthy OS/security rebuild.

The normal image must explicitly fail if the KVM/libvirt HCI host stack or VirtUI Manager leaks into it.

## 10. Supply chain and CI

The repository builds **both products at both CPU baselines in parallel**: Rose and Rose HCI for x86-64-v3 and x86-64-v2.

Required behavior:

- resolve the normal upstream mergerfs release once per workflow
- resolve `mergerfs:stable-v2` to an exact digest for compatibility builds
- resolve the matching Home Server Base `:stable` / `:stable-v2` parent and package artifact references to exact digests
- UPSide and Superfile are common verified package inputs
- VirtUI Manager is resolved and consumed only for HCI
- shared minimal-plus/common feature layer
- HCI-only virtualization delta
- functional critical health checks before push
- optional health summary after critical checks
- Cosign sign exact published image digests
- verify signatures after publication
- repository-specific image trust for bootc updates
- no credentials or site-specific data in layers
- no third-party source-build toolchains in Rose for packages already produced by Home Server Packages

Published stable tags:

- normal moving `:10`
- normal immutable `10-YYYYMMDD-<git-sha>`
- compatibility moving `:10-v2`
- compatibility immutable `10-v2-YYYYMMDD-<git-sha>`

Testing uses the matching `:testing` / `:testing-v2` moving tags and immutable prefixes.

A GitHub Release is created only after **all four** stable matrix builds succeed.

## 11. Development/readiness policy

Current status: **development / VM-testing only**.

Do not deploy on a production or real home server yet.

```text
builds
  -> boots
  -> VM tested
  -> bare-metal tested
  -> storage tested
  -> GPU/media tested
  -> HCI tested
  -> bootc update/rollback tested
  -> real workloads tested
  -> extended use
  -> recommended
```

## 12. Testing plan

### CI — both images

- build and bootc lint
- critical health contract
- real mergerfs FUSE smoke test
- Btrfs userspace smoke test
- optional/degraded report
- base/HCI separation check

### VM validation — both images

- first boot / reboot / shutdown
- networking, SSH and firewalld
- Cockpit
- Podman and a persistent Quadlet
- SELinux enforcing
- storage tooling
- 4 GiB zram
- bootc update/rollback
- NUT/Tailscale/NetBird remain unconfigured until explicitly enabled

### HCI VM validation

- Cockpit Machines
- virsh / virt-install / VirtUI Manager
- create and boot a VM
- storage pool and networking
- bridge networking
- UEFI guest
- virtual TPM
- graceful VM shutdown

### Bare-metal validation

- UEFI install/boot
- Ethernet/Wi-Fi firmware
- USB/NVMe/SATA
- SMART/sensors/fwupd
- CPU microcode
- Intel/AMD GPU firmware and `/dev/dri`
- Btrfs data volumes
- mergerfs
- bootc update/rollback

### Real workloads

Deploy actual Quadlets including Jellyfin and validate permissions, SELinux, bind mounts, networking, mergerfs-backed media paths, `/dev/dri` device passthrough, and real Intel/AMD hardware transcoding using the container-provided media userspace stack.

## 13. Installer validation

The [online installer](../installer/README.md) lives in this repository. A manual ISO build serves both Rose editions and both CPU baselines. The user selects the image during installation.

Start with disposable VMs. Verify network recovery, disk selection, account creation and the installed bootc tracking reference for each image. Keep bare-metal testing for a later trial with unrelated disks disconnected.

## 14. Production trial safety

Do not replace the current uCore server immediately.

Preferred future trial:

1. keep the known-good uCore OS SSD untouched
2. install Home Server Rose HCI to a second SSD
3. boot Rose from that SSD
4. leave media/family/VM data disks intact
5. restore machine-specific host config and Quadlets
6. validate workloads over time
7. fall back by booting the original uCore SSD

Clonezilla remains an additional backup option.

## 15. References

- Universal Blue uCore: https://github.com/ublue-os/ucore
- Home Server Gina: https://github.com/home-server-project/home-server-gina
- Home Server Packages: https://github.com/home-server-project/packages
- AlmaLinux bootc images: https://github.com/AlmaLinux/bootc-images

## 16. Short definition

**Home Server Rose** is an AlmaLinux 10 minimal-plus bootc image for self-hosted servers with Podman Quadlets, Cockpit, storage/NAS tooling, broad hardware support, container-first Intel/AMD media acceleration, UPS integration, VPN tooling and practical terminal administration tools.

**Home Server Rose HCI** is that exact same image plus KVM/QEMU/libvirt, Cockpit Machines, virsh, virt-install, VirtUI Manager and direct virtualization dependencies.

The objective is a **boring, understandable and recoverable home-server host** on a slower-moving enterprise-Linux base, with applications deployed reproducibly as Podman Quadlets.
