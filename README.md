# Studio Brief Lab

A competition prototype for Snipe Shot Studio. It estimates a video package and prepares a local brief draft. It does not send messages, accept orders, take payments or reserve dates. Drafts disappear when the tab closes or refreshes.

## Run

Serve this folder with a static HTTP server and open index.html. The page works without an AI key. The optional assistant requires a visitor-selected compatible model and key. Messages and read page data go to that provider. Never commit a key.

## Source and license

Original studio page and action wrappers, developed with AI assistance. Browser runtime, build-generated bridge and test helpers are adapted from the Apache-2.0 Cognizant AI Lab agentic-web reference project: https://github.com/cognizant-ai-labs/agentic-web . The runtime is unchanged. See LICENSE and runtime/LICENSE.txt. No sponsor affiliation is claimed.

## Limitations

The bridge exports no remote page actions. Other sites can load the network but cannot read a visitor's drafts. No peer network calls are configured. No live-model inference test has been completed. Six page-logic tests pass; these do not prove an LLM will behave correctly.

## Tests

`node --test tests/page.test.mjs`
