# speedtest-go runtime

MudiModem bundles the Linux ARM64 build of
[showwin/speedtest-go](https://github.com/showwin/speedtest-go) v1.7.10 for the
optional, manual-only Speedtest.net-compatible engine.

- Upstream release asset: `speedtest-go_1.7.10_Linux_arm64.tar.gz`
- Release archive SHA-256:
  `8aa7f95b1fd57ebf79960017aa52d9a07d4372693dbfd40fae84464122d7e425`
- Extracted binary SHA-256:
  `4f7d9a6d7e6f15fef892a46ca791f280d0699cbe52ca994bd4765ff1816fc44e`
- License: MIT; the upstream license is installed alongside the binary.

The binary is used only for explicit Speedtest.net runs. Scheduled tests
always use MudiModem's smaller Cloudflare engine.
