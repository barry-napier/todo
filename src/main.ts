import { describeList } from "./core/list.ts";

const summary = document.createElement("p");
summary.id = "summary";
summary.textContent = describeList([]);
document.querySelector("main")?.append(summary);
