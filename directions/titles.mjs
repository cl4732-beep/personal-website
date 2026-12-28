import { readFileSync } from 'node:fs';
import { displayTitle, displayAuthor } from '../src/lib/book-display.ts';
const { books } = JSON.parse(readFileSync(new URL('../src/data/books/snapshot.json', import.meta.url)));
console.log(JSON.stringify(books.map((b) => ({ id: b.id, ...displayTitle(b.name), author: displayAuthor(b.author) }))));
