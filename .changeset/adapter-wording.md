---
'@stephook/protocol': patch
'@stephook/sdk': patch
---

`expose` lists adapters, not drivers: the type is now `Adapter` and the list `adapters`, and the
schema descriptions and errors say "adapter". `Driver` and `drivers` remain as deprecated aliases.
