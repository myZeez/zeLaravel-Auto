#!/usr/bin/env node
import { runCli } from "./core/application.js";

runCli(process.argv).then((exitCode) => {
  process.exitCode = exitCode;
});
