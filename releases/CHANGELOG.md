#### Version 1.3.x
- Changed: requires Foundry VTT v13 or newer (verified on v14). Rewritten for ApplicationV2.
- Fixed: Token Stamp button missing from the Token and Prototype Token configuration windows.
- Fixed: broken RollAdvantage logo on the button (the icon is now bundled with the module).
- Fixed: updated the Token Stamp iframe URL.
- Changed: manifest uses the v10+ format (`id`, `compatibility`); links point to the RollAdvantage GitHub organisation.
- Changed: build tooling updated to run on current Node.js (sass, rollup 4).

#### Version 1.2.x
- Fixed: compatibility with 0.9.x - Thanks @LebombJames (LebombJames#1611)

#### Version 1.1.x
- Fixed: compatibility with 0.8.x
- Fixed: refactored createDirectory method to catch errors correctly
- Changed: tokens are imported with "{image name}-{guid}.png" naming scheme
- Added: Token Path setting to be able to choose where imported tokens are saved.
- Fixed: token stamp wasn't available in Pathfinder 1 system

#### Version 1.0.x
- Prototype integration of Token Stamp 2 with Foundry Prototype Token dialog.
