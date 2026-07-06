import fs from "fs";
import * as cheerio from "cheerio";

const WIKI_URL = "https://oldschool.runescape.wiki/w/Quests/List";

function clean(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

async function main() {
  const response = await fetch(WIKI_URL, {
    headers: {
      "User-Agent": "OSRS Quest Competition Prototype - personal project",
    },
  });

  if (!response.ok) {
    throw new Error(`Wiki request failed: ${response.status}`);
  }

  const html = await response.text();

  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync("data/wiki-quest-list.html", html);

  const $ = cheerio.load(html);

  const quests: any[] = [];
  const seenNames = new Set<string>();

  $("table").each((tableIndex, table) => {
    if (tableIndex !== 1 && tableIndex !== 3) return;

    const headers = $(table)
      .find("tr")
      .first()
      .find("th,td")
      .map((_, cell) => clean($(cell).text()))
      .get();

    const lowerHeaders = headers.map((h) => h.toLowerCase());

    const nameIndex = lowerHeaders.findIndex((h) => h === "name");
    const difficultyIndex = lowerHeaders.findIndex((h) => h === "difficulty");
    const lengthIndex = lowerHeaders.findIndex((h) => h === "length");
    const questPointsIndex = lengthIndex + 1;
    const seriesIndex = lowerHeaders.findIndex((h) => h === "series");
    const releaseDateIndex = lowerHeaders.findIndex((h) =>
      h.includes("release date")
    );

    if (nameIndex === -1 || difficultyIndex === -1 || lengthIndex === -1) {
      return;
    }

    console.log(`Parsing table ${tableIndex}: ${headers.join(" | ")}`);

    $(table)
      .find("tr")
      .slice(1)
      .each((_, row) => {
        const cells = $(row)
          .find("td,th")
          .map((_, cell) => clean($(cell).text()))
          .get();

        if (cells.length <= Math.max(nameIndex, difficultyIndex, lengthIndex)) {
          return;
        }

        let name = cells[nameIndex];

        if (!name) return;

        if (name === "Recipe for Disaster") return;

        if (name.startsWith("Recipe for Disaster/")) {
          name = name.replace("Recipe for Disaster/", "RFD - ");
        }

        if (seenNames.has(name)) return;

        seenNames.add(name);

        const difficulty = cells[difficultyIndex];
        const length = cells[lengthIndex];
        const questPoints = Number(cells[questPointsIndex]) || 0;
        const series = seriesIndex >= 0 ? cells[seriesIndex] : "";
        const releaseDate =
          releaseDateIndex >= 0 ? cells[releaseDateIndex] : "";

        quests.push({
          id: quests.length + 1,
          name,
          questPoints,
          difficulty,
          length,
          members: tableIndex === 3,
          series,
          releaseDate,
        });
      });
  });

  fs.writeFileSync("data/quests.json", JSON.stringify(quests, null, 2));

  console.log(`Saved ${quests.length} quests to data/quests.json`);
  console.log("Free:", quests.filter((q) => !q.members).length);
  console.log("Members:", quests.filter((q) => q.members).length);
  console.log("QP missing:", quests.filter((q) => q.questPoints === 0).length);
  console.log("First 5:");
  console.log(quests.slice(0, 5));
  console.log("Last 5:");
  console.log(quests.slice(-5));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});