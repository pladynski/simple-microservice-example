# Graftcode version

This fork replaces the REST call between the API gateway and the quote service with [Graftcode](https://www.graftcode.com). The topology stays the same: `QuoteService` (Python) runs in its own process on its original port 5000, and `ApiGateway` (Node.js, Express) runs in a separate process on port 3000 and calls the quote service over the network on localhost. The quote service is now hosted by Graftcode Gateway (`gg`) instead of Flask. The gateway calls it through a graft package that Graftcode generated from the Python code, instead of `axios` + `GET /api/quote`. The browser-facing API of the gateway (`GET /api/status`, `GET /api/randomquote`) and the frontend are unchanged.

## What changed (commit `19a1383`)

- `QuoteService/main.py` (producer): the Flask app and its `/api/quote` route are replaced in place by a plain class with a static method, `QuoteService.quote() -> Quote`. It keeps the same logic: the quotes are loaded from `quotes.txt` and one is picked with `random.choice`. `Quote` is now a `@dataclass` with the same two fields (`quote`, `by`). The Flask 404 handler is gone because there are no HTTP routes left. `python main.py` still starts the service, but now it runs `gg --runtime python --modules ./main.py --types main.QuoteService,main.Quote --port 5000`.
- `QuoteService/pyproject.toml` (new, 4 lines): the module name and version that Graftcode uses for the generated graft (`quote-service` 1.0.0).
- `ApiGateway/index.js` (caller): `axios.get(QUOTES_API + '/api/quote')` is replaced by `await QuoteService.quote()` from the generated graft `@graft/pypi-quote-service_1cp566`. The gateway still returns the same JSON, `{ time, quote: { quote, by } }`, and still returns `500 {"message": "Internal server error"}` when the call fails. `QUOTES_API` is still the setting for where the quote service runs, but now it is the `gg` WebSocket address (`ws://localhost:5000/ws`) and is used as `GraftConfig.host`.
- Dependencies: `axios` is replaced by the graft in `ApiGateway/package.json` and `yarn.lock`. `flask` is removed from `QuoteService/requrinments.txt`, which is now empty (the quote service only uses the standard library). `.graftcode/` (binaries that `gg` extracts at startup) is added to `QuoteService/.gitignore`.
- Not changed: `FrontendApplication`, `quotes.txt`, the Dockerfiles and `docker-compose.yml`. The Docker setup was not converted or tested. The Python image would also need `gg`, and `QUOTES_API` would be `ws://quotes:5000/ws`.

Diff stats (`git diff --numstat fb8d0b1 19a1383`):

| Part | Files | Added | Removed |
|---|---|---|---|
| Caller (`ApiGateway/index.js`) | 1 | 7 | 4 |
| Producer (`QuoteService/main.py`) | 1 | 18 | 20 |
| Producer module metadata (`QuoteService/pyproject.toml`) | 1 | 4 | 0 |
| Dependencies (`ApiGateway/package.json`, `QuoteService/requrinments.txt`) | 2 | 1 | 2 |
| `QuoteService/.gitignore` | 1 | 2 | 1 |
| **Total without lock files** | 6 | 32 | 27 |
| `ApiGateway/yarn.lock` | 1 | 49 | 21 |
| **Total** | 7 | 81 | 48 |

## How to run locally

Requirements: Python 3.10 or newer, Node.js (tested with 24.22), Yarn 1 (for example `npx yarn@1.22.22`), and `gg` ([install](https://github.com/grft-dev/graftcode); tested with Gateway 1.5.1).

```bash
git clone https://github.com/pladynski/simple-microservice-example.git
cd simple-microservice-example

# terminal 1: the quote service, hosted by gg on ws://localhost:5000/ws
cd QuoteService && python main.py

# terminal 2: the API gateway on http://localhost:3000, calling the quote service through the graft
cd ApiGateway && yarn install --frozen-lockfile && QUOTES_API=ws://localhost:5000/ws yarn start

curl http://localhost:3000/api/status        # {"status":"ok"}
curl http://localhost:3000/api/randomquote   # {"time":...,"quote":{"quote":"...","by":"..."}}
```

`gg` needs the shared `libpython` of the interpreter. On the test machine Python 3.10 came from `uv`, so the quote service was started with `HYPERTUBE_PYTHON_RUNTIME_PATH=<python>/lib/libpython3.10.so PYTHONHOME=<python> python3.10 main.py`. The gateway prints the configuration sources that the graft checks (`[GraftConfig] ...`) when it makes the first call.

The graft is already recorded in `ApiGateway/package.json` and `yarn.lock`. To regenerate it, start the quote service and use the `npm install --registry ...` command that `gg` prints. With Yarn 1, put `@graft:registry=<that registry>` in a temporary `.npmrc` and run `yarn add <package>@1.0.0 --update-checksums`, because the registry metadata has no integrity hash.

## Smoke test (2026-12-16)

The test ran from a fresh clone of this repository with Node.js 24.22.3, Python 3.10.22 and Gateway 1.5.1. It compared the results with the upstream REST version (commit `fb8d0b1`, Flask 3.1.3 on the same Python). Each service ran as its own process: `gg` on port 5000 and the Node.js gateway on port 3000. The gateway process was the only TCP client of port 5000.

- `GET /api/status`, 20 sequential `GET /api/randomquote` calls, two unknown routes (404) and 40 concurrent `GET /api/randomquote` calls gave the same results as the REST version: the same status codes and JSON shape, and every returned quote is a line from `quotes.txt`. The quotes themselves are random in both versions.
- When the quote service was stopped, `GET /api/randomquote` returned the same `500 {"message":"Internal server error"}` as the REST version. After the quote service was restarted, the next call succeeded, and the gateway process kept running.

Links: [graftcode.com](https://www.graftcode.com), [REST vs. Graftcode](https://www.graftcode.com/compare/rest), [quick start: expose a backend (Python)](https://github.com/grft-dev/graftcode-quick-start-guide/blob/main/2-expose-backend/python.md), [connect microservices (JavaScript)](https://github.com/grft-dev/graftcode-quick-start-guide/blob/main/3-connect-microservices/javascript.md). Graftcode is free to use; only the Enterprise plan is paid.

---

# Simple Microservice Example

A very simple microservice example with NodeJS, Python and Docker

## Run the API gateway

- Install `docker` and `docker-compose` according to your operating system

- Clone the repository and navigate to it

- Run `docker-compose up` to start the services

- Try `GET http://YOUR_HOST:3000/api/status` to check whether application is running

## Build the frontend

The application uses a frontend written with plain html with jQuery and to style with Bulma.
This is built with webpack. This default application is built assuming you are using the `localhost`.

To build this to fit your own **IP Address** please follow the steps before you running the `docker-compose up`

- Install NodeJs on your system

- Go to FrontendApplication directory

- Run `npm install` or if you have yarn `yarn` to install packages

- Now you need to set the API Gateway for this frontend application. It can be any host you have. 
    - Let's say you are hosting this application on `http://example.com` then your `API_GATEWAY` would be this one. 
    - If you are hosting in some machine with IP `123.324.345.1` then your `API_GATEWAY` would be your IP.

- To pass this setting to webpack build you need to set an Environment Variable
    - Windows : `set API_GATEWAY=http://YOUR_HOST`
    - Linux/Max : `API_GATEWAY=http://YOUR_HOST`
    * Remember no / at the end of the URL to get your web app work

- Now you can do `npm run build` or `yarn build`

- Check `dist/` folder for newly created index.html and the main.js

- Now run the `docker-compose up` on the root folder of project and check `http://YOUR_HOST:8080` to see web app 

![image](https://user-images.githubusercontent.com/13379595/42726706-82eb0ae6-87b6-11e8-8456-d933b9dfa73b.png)
