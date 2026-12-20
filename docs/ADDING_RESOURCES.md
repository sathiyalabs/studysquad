# Adding a resource to the library

The library lives in `src/config/library-catalog.ts`. Each entry is a plain object in
`LIBRARY_RESOURCES`. The library page, resource pages and the 3D shelves all read from it.

## What may go in

| Kind | Allowed | Examples |
| --- | --- | --- |
| Open licence | Books under Creative Commons, GNU FDL or similar | OpenStax, Open Data Structures |
| Public domain | Works whose copyright has expired | Project Gutenberg classics |
| Free to read at source | Books an author or institution shares free but doesn’t openly license. **Link only, never copy.** | Operating Systems: Three Easy Pieces |
| Original | Notes and practice written for StudySquad | the `notes-*` and `practice-*` samples |

Never add a copyrighted book, scan or PDF unless its licence or its owner allows it. Never upload files
into the repository for the library.

## Fields

- `id`: short, unique, lower-case with dashes. It becomes the page address `/library/<id>`.
- `title`, `authors`: exactly as the source gives them.
- `kind`: `textbook`, `notes`, `practice`, `reading` or `course`.
- `subjects`, `level`: used by the filters.
- `summary`: one or two sentences in your own words.
- `license`: `{ kind, name, url }`. `kind` is `open`, `public-domain`, `free-to-read` or `original`.
- `source`: `{ name, url }`, the page where the resource officially lives.
- `readUrl`: where a student reads it.
- `readerPdfUrl` (optional): only for **openly licensed** PDFs. These can be read inside the 3D library.
  The proxy at `/api/books/proxy` only fetches these exact addresses, so a new host is allowed
  automatically when you add it here.
- `sample: true`: for example content written to show how the library works.

## Putting a book on a 3D shelf

Shelves are listed in `FLOOR_SHELVES` in `src/config/engineering-books.ts`. A shelf book must be an
openly licensed catalogue entry with a `readerPdfUrl`, and it needs a short entry in `NOTES` (study notes
in your own words about the book’s topics; they are shown as “StudySquad notes”, never as the book’s text).

Run `npm run test` afterwards: the tests check that every shelf book is a real, openly licensed catalogue
entry.
