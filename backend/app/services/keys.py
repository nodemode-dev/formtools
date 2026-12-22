"""Language model provider keys through the family's shared key store (app/core/form_secrets.py, CONTRACTS.md C5).

start() runs once when the engine starts, before any key is read; on Android the shell's Keystore-unwrapped data key
comes with it. formtools kept no provider keys before 0.17.0, so there is nothing earlier to move into the store.
"""

from app.core import config, form_secrets, key_index

SecretsError = form_secrets.SecretsError
_started: dict = {"done": False}


def start(android_key=None) -> None:
    form_secrets.configure(config.APP_NAME, config.data_dir(), android_key=android_key)
    _started["done"] = True


def ready() -> None:
    if _started["done"]:
        return
    if config.is_android():
        raise SecretsError("the app gave the engine no data key from the Android Keystore, so keys cannot be kept")
    start()


def get(name: str) -> str | None:
    ready()
    return key_index.get(name)


def put(name: str, value: str) -> None:
    ready()
    key_index.adopt()
    if value:
        key_index.put(name, value)
    else:
        key_index.delete(name)


def saved(name: str) -> tuple[bool, str]:
    ready()
    key_index.adopt()
    return key_index.summary(name)


def kept() -> str:
    ready()
    return "keychain" if not config.is_android() and key_index.store() == "system" else "file"
