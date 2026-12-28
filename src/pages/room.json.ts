import { roomBooks, roomEssays } from '../lib/room';

/** What the 3D room needs to draw the records and the books. */
export async function GET() {
  const { books } = await roomBooks();
  return new Response(JSON.stringify({ essays: await roomEssays(), books }), {
    headers: { 'Content-Type': 'application/json' },
  });
}
