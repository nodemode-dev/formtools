RELEASE = "0.1.0"

ARCHIVES: dict[str, str] = {
    "aarch64-apple-darwin": "95e10a4b35e9bd527eeca90cfe85431cfb991a21f3fe61c5a393e93757c2b7a4",
    "x86_64-apple-darwin": "a46369002509013dfb7c9f1f5ea010e7053988181dd7c63fc081c25b5c9c4baf",
    "x86_64-unknown-linux-gnu": "dae6c5453cd9791c3b274d087e99690a17ecec4a32575546f899f04de48f59ac",
    "x86_64-pc-windows-msvc": "94f705d2c71cb71689ccba23c7f0c74e9da12c033d0d10ee59edfbacd6800ec1",
}

FILES: dict[str, tuple[tuple[str, str], ...]] = {
    "aarch64-apple-darwin": (("formremote", "8fd4b00a31d016549604fdaef60299be992a4c93becde0c4ca98c9381270f9f4"),),
    "x86_64-apple-darwin": (("formremote", "51fcb584de5f0441cd48015ed0b051c14eb840da53e4a812113cf0ba4cbf8d1d"),),
    "x86_64-unknown-linux-gnu": (("formremote", "89948aa33d280e0dc24c5bda15f336ce0caf4a68f6f47474fc9480540777cafb"),),
    "x86_64-pc-windows-msvc": (("formremote.exe", "42fffe762cd8559e0eea3337e04eeda0d635028927b306fb20b05028e4ab6272"),),
}
