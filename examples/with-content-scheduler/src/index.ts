import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type Asset = {
  lookId: string;
  lighting: string;
  movement: string;
  videoPath: string;
  photoBatch: string[];
};

type ScheduleEntry = {
  publishDate: string;
  weekday: string;
  bestPublishTime: string;
  postType: string;
  lookId: string;
  lighting: string;
  movement: string;
  mediaPath: string;
  captionHint: string;
};

const totalLooks = Array.from(
  { length: 70 },
  (_, index) => `Look_${String(index + 1).padStart(3, "0")}`,
);

const lightings = [
  "落日暮光 (Sunset)",
  "百葉窗陰影 (Shutter)",
  "私人試衣間冷白光 (Nordic Studio)",
  "高級絲綢頂光 (Luxury Toplight)",
];

const cameraMovements = Array.from(
  { length: 15 },
  (_, index) => `Handheld_Movement_${String(index + 1).padStart(2, "0")}`,
);

const targetWeekdays = new Set([1, 3, 5, 6]);
const weekdayLabels = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];

const createSeededRandom = (seed: number) => {
  let state = seed >>> 0;

  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const shuffle = <T>(items: T[], random: () => number): T[] => {
  const result = [...items];

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }

  return result;
};

const sample = <T>(items: T[], count: number, random: () => number): T[] =>
  shuffle(items, random).slice(0, count);

const addDays = (date: Date, days: number): Date => {
  const nextDate = new Date(date);
  nextDate.setUTCDate(nextDate.getUTCDate() + days);
  return nextDate;
};

const formatDate = (date: Date): string => date.toISOString().slice(0, 10);

const toCsvValue = (value: string): string => {
  const escapedValue = value.replaceAll('"', '""');
  return `"${escapedValue}"`;
};

const createAssetPool = (random: () => number): Asset[] => {
  const assets: Asset[] = [];

  for (const look of totalLooks) {
    for (const lighting of lightings) {
      for (const movement of sample(cameraMovements, 3, random)) {
        assets.push({
          lookId: look,
          lighting,
          movement,
          videoPath: `/assets/videos/${look}_${lighting}_${movement}.mp4`,
          photoBatch: Array.from(
            { length: 5 },
            (_, index) => `/assets/photos/${look}_${lighting}_${index + 1}.jpg`,
          ),
        });
      }
    }
  }

  return shuffle(assets, random);
};

const createSchedule = ({ totalWeeks = 24, seed = 20260622 } = {}): ScheduleEntry[] => {
  const random = createSeededRandom(seed);
  const assetPool = createAssetPool(random);
  const startDate = new Date(Date.UTC(2026, 5, 22));
  const schedule: ScheduleEntry[] = [];
  let assetIndex = 0;
  let lastLook: string | undefined;
  let lastLighting: string | undefined;

  for (let week = 0; week < totalWeeks; week += 1) {
    for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
      const loopDate = addDays(startDate, week * 7 + dayOffset);
      const weekday = loopDate.getUTCDay() === 0 ? 6 : loopDate.getUTCDay() - 1;

      if (!targetWeekdays.has(weekday)) {
        continue;
      }

      let attempts = 0;
      let selectedAsset = assetPool[assetIndex % assetPool.length];

      while (
        (selectedAsset.lookId === lastLook || selectedAsset.lighting === lastLighting) &&
        attempts < 20
      ) {
        assetIndex += 1;
        selectedAsset = assetPool[assetIndex % assetPool.length];
        attempts += 1;
      }

      lastLook = selectedAsset.lookId;
      lastLighting = selectedAsset.lighting;

      const isCarousel = weekday === 5;
      const postType = isCarousel ? "IG Carousel (多圖貼文)" : "Reels / TikTok 短影音";
      const mediaPath = isCarousel
        ? selectedAsset.photoBatch.slice(0, 4).join(", ")
        : selectedAsset.videoPath;
      const captionHint = isCarousel
        ? `${selectedAsset.lookId} // Editorial view under ${selectedAsset.lighting}.`
        : `Motion archival: ${selectedAsset.lookId}. Captured with ${selectedAsset.movement}.`;

      schedule.push({
        publishDate: formatDate(loopDate),
        weekday: weekdayLabels[weekday],
        bestPublishTime: "21:30 - 23:00",
        postType,
        lookId: selectedAsset.lookId,
        lighting: selectedAsset.lighting,
        movement: selectedAsset.movement,
        mediaPath,
        captionHint: `${captionHint} Less is more. 🕊️`,
      });

      assetIndex += 1;
    }
  }

  return schedule;
};

const toCsv = (schedule: ScheduleEntry[]): string => {
  const headers: Array<keyof ScheduleEntry> = [
    "publishDate",
    "weekday",
    "bestPublishTime",
    "postType",
    "lookId",
    "lighting",
    "movement",
    "mediaPath",
    "captionHint",
  ];

  const labels = [
    "發布日期",
    "星期",
    "最佳發布時間",
    "貼文類型",
    "衣服編號 (Look)",
    "光源類別 (Lighting)",
    "運鏡模式 (Movement)",
    "待發布檔案路徑",
    "文案結構建議 (老錢風極簡語錄)",
  ];

  const rows = schedule.map((entry) =>
    headers.map((header) => toCsvValue(entry[header])).join(","),
  );

  return [labels.map(toCsvValue).join(","), ...rows].join("\n");
};

const main = async () => {
  const schedule = createSchedule();
  const outputPath = join(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "dist",
    "old-money-brand-6-month-schedule.csv",
  );

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${toCsv(schedule)}\n`, "utf8");

  console.log("✅ 成功為 70 套服飾資產建立半年自動化排程！");
  console.log(`📊 已生成排程規劃表：${outputPath}`);
  console.log(`📅 總計規劃發布次數：${schedule.length} 次（高畫質不重複交叉呈現）`);
};

await main();
