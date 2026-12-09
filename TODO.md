# Fix: "argument handler must be a function" error

## Steps
- [x] Analyze root cause (missing `pageController.updatePage` handler)
- [x] Add `updateData(table, data, where)` to `models/commonModel.js`
- [x] Add missing `exports.updatePage` handler to `controllers/pageController.js`
- [x] Restart server with `npx nodemon app.js` and verify it runs

