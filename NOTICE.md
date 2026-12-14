# Fixture provenance

The signed transaction sample contains a compressed fragment of the SOLAMA V3 archive. Its upstream model is [Qwen2.5-1.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9). The upstream license is reproduced in [fixtures/LICENSE.txt](fixtures/LICENSE.txt).

The sample uses Zstandard compression, packet framing and XOR parity. The manifest identifies the source revision, file name, digest and encoding. The JSON fixtures contain public signatures and serialized transaction bytes. Slot numbers are metadata supplied by the archive, outside the signed message.

