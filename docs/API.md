# Backend API

The full reference lives with the server: [ReCircle_BE `docs/API.md`](https://github.com/jnuxvku/ReCircle_BE/blob/main/docs/API.md).

## How the app uses it

- `src/api/types.ts` lists every call the screens make.
- `src/api/http.ts` sends them to the server in `VITE_API_URL`.
- `src/api/local.ts` answers them from sample data in the browser when `VITE_API_URL` is not set (GitHub Pages, tests).

`local.ts` follows the server's rules. When a rule changes on the server, change it there too; `src/__tests__/local-api.test.ts` covers the shared rules.

There is no login yet. The app sends the chosen role as `X-Role: resident` or `X-Role: collector`, and the server maps it to one shared demo account each.
