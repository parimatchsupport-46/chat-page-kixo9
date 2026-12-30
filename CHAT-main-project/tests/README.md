# Local Firestore rules checks

These synthetic tests run against the local Firestore emulator only, never real Firebase. Start an isolated emulator on 127.0.0.1:8099 for project `demo-wassi-test` with `firestore.rules`, then run `python3 tests/firestore_rules_emulator_test.py` (Python requests required). Never expose the emulator to the public internet. Tests do not replace a real deployment test or a security review.
