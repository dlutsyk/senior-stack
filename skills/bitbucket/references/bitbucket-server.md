# Bitbucket Data Center / Server

This skill targets **Bitbucket Cloud** (`https://api.bitbucket.org/2.0`).

On **Bitbucket Server** or **Data Center**, REST paths and hosts differ (for example `https://<host>/rest/api/1.0/...`). Use that product’s REST docs and credentials (HTTP bearer or personal tokens) instead of this script unless you add a second base URL mode to `lib/auth.mjs`.
