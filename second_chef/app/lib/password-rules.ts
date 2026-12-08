// Password rules shared by the server (app/lib/auth.ts) and the registration form, so the two cannot drift apart.
// Specification: at least 10 characters, and no well-known leaked passwords. The check runs offline:
// no password ever leaves the server.

export const passwordMinLength = 10;
export const passwordMaxBytes = 72; // bcrypt ignores everything past 72 bytes
export const passwordRulesText = `Legalább ${passwordMinLength} karakter, benne betű és szám. Gyakori jelszó nem használható.`;

// Words that leaked-password lists are full of, Hungarian ones included. "jelszo2025" or "Budapest1234"
// is one of these words with digits around it, so the word alone is enough to refuse it.
const commonWords = new Set([
  'password', 'passw0rd', 'pass', 'jelszo', 'jelszavam', 'titok', 'titkos', 'qwerty', 'qwertz', 'asdf', 'asdfgh',
  'asdfghjkl', 'yxcvbn', 'zxcvbn', 'abc', 'abcd', 'abcde', 'abcdef', 'admin', 'administrator', 'root', 'user',
  'login', 'welcome', 'letmein', 'iloveyou', 'love', 'monkey', 'dragon', 'football', 'baseball', 'soccer',
  'sunshine', 'princess', 'master', 'shadow', 'superman', 'batman', 'trustno', 'starwars', 'pokemon', 'minecraft',
  'test', 'teszt', 'tesztelo', 'demo', 'guest', 'vendeg', 'hello', 'szia', 'helo', 'alma', 'korte', 'macska',
  'cica', 'kutya', 'kutyus', 'szerelem', 'szeretlek', 'magyar', 'magyarorszag', 'hungary', 'budapest', 'debrecen',
  'szeged', 'pecs', 'gyor', 'miskolc', 'ferencvaros', 'fradi', 'barcelona', 'liverpool', 'chelsea', 'arsenal',
  'secondchef', 'second', 'chef', 'recept', 'receptek', 'szakacs', 'fozes', 'kamra', 'nyar', 'tel', 'tavasz',
  'osz', 'summer', 'winter', 'spring', 'autumn', 'january', 'januar', 'december', 'qazwsx', 'zaq', 'qweasd',
]);

// Exact leaked passwords that already pass the length and letter+digit rules.
const commonPasswords = new Set([
  '1q2w3e4r5t', '1q2w3e4r5t6y', 'q1w2e3r4t5', 'q1w2e3r4t5y6', '1qaz2wsx3edc', 'zaq12wsx34', 'a1b2c3d4e5',
  'a1b2c3d4e5f6', '1a2b3c4d5e', 'abcdefg123', 'abcdefgh12', 'abc1234567', 'abcd123456', 'qwer123456',
  'qwerty1234', '1234567890a', 'a1234567890', '123456789a', 'a123456789', '1234567890q', 'q123456789',
  '123456789q', '1234qwerasdf', 'qwertyuiop1', 'aaaaaaaaa1', 'aaaaaa1111', 'aa12345678', 'zz12345678',
]);

function normalize(password: string) {
  return password.toLocaleLowerCase('hu').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** True for a known leaked password or one built from a common word plus digits and symbols. */
export function isCommonPassword(password: string) {
  const plain = normalize(password);
  if (commonPasswords.has(plain)) return true;
  const letters = plain.replace(/[^a-z]/g, '');
  const rest = plain.replace(/[a-z]/g, '');
  if (commonWords.has(letters)) return true;
  // One character repeated ("aaaaaaaaa1"), or one or two letters plus a counting run ("ab12345678").
  const repeated = /^(.)\1+\d*$/.test(plain);
  const countingRun = letters.length <= 2 && '01234567890'.includes(rest);
  return repeated || countingRun;
}

/** The first rule a new password breaks, as a message for the user, or null when it is acceptable. */
export function passwordProblem(password: string): string | null {
  if (password.length < passwordMinLength) return `A jelszó legalább ${passwordMinLength} karakter legyen.`;
  if (new TextEncoder().encode(password).length > passwordMaxBytes) return 'A jelszó legfeljebb 72 bájt lehet.';
  if (!/[A-Za-zÀ-ž]/.test(password) || !/\d/.test(password)) return 'A jelszóban legyen betű és szám is.';
  if (isCommonPassword(password)) return 'Ez a jelszó túl gyakori, könnyen kitalálható. Válassz egyedibbet.';
  return null;
}
