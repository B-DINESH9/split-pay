import fs from 'fs';

// 1. Append .env to .gitignore
const gitignorePath = '.gitignore';
let gitignore = fs.readFileSync(gitignorePath, 'utf8');
if (!gitignore.includes('.env')) {
  gitignore += '\n# Environment variables\n.env\n.env.*\n';
  fs.writeFileSync(gitignorePath, gitignore);
}

// 2. Delete scratch files
const filesToDelete = [
  'clean-user.js',
  'create-user-js.js',
  'rename-app.js',
  'run-sql.js',
  'test-login.js',
  'check-profile.js',
  'confirm-users.js',
  'reset-passwords.js',
  'search-name.js',
  'sync-profiles.js',
  'fix-rls.sql'
];

filesToDelete.forEach(file => {
  if (fs.existsSync(file)) {
    fs.unlinkSync(file);
    console.log(`Deleted ${file}`);
  }
});
