import { Client, GatewayIntentBits } from "discord.js";
import ytch from "yt-channel-info";
import cron from "node-cron";
import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config();

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

let lastYouTubeVideo = null;
let lastTikTokVideo = null;
let wasLive = false;

client.once("ready", () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
  client.user.setActivity("👀 Watching YouTube & TikTok", { type: 3 });
});

// Function to check YouTube channel
async function checkYouTube() {
  try {
    const response = await ytch.getChannelVideos({
      channelId: process.env.YOUTUBE_CHANNEL_ID,
      sortBy: "newest",
    });

    if (response.items && response.items.length > 0) {
      const latest = response.items[0];
      if (latest.videoId !== lastYouTubeVideo) {
        lastYouTubeVideo = latest.videoId;
        const channel = await client.channels.fetch(process.env.DISCORD_CHANNEL_ID);
        channel.send(`@everyone 🎬 New YouTube video: **${latest.title}**\nhttps://youtu.be/${latest.videoId}`);
      }
    }
  } catch (err) {
    console.error("YouTube check error:", err);
  }
}

// Function to check TikTok profile for latest post or live status
async function checkTikTok() {
  try {
    const url = `https://www.tiktok.com/@${process.env.TIKTOK_USERNAME}`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    const html = await res.text();

    // Look for live badge
    const isLive = html.includes('"liveRoomId"');

    // Get latest video link
    const match = html.match(/"id":"(\d+)","createTime":"\d+"/);
    const latestTikTokId = match ? match[1] : null;

    const channel = await client.channels.fetch(process.env.DISCORD_CHANNEL_ID);

    if (isLive && !wasLive) {
      wasLive = true;
      channel.send(`@everyone 🔴 **${process.env.TIKTOK_USERNAME}** is LIVE on TikTok!\n${url}`);
    } else if (!isLive && wasLive) {
      wasLive = false;
    }

    if (latestTikTokId && latestTikTokId !== lastTikTokVideo) {
      lastTikTokVideo = latestTikTokId;
      channel.send(`@everyone 🎥 New TikTok post!\nhttps://www.tiktok.com/@${process.env.TIKTOK_USERNAME}/video/${latestTikTokId}`);
    }
  } catch (err) {
    console.error("TikTok check error:", err);
  }
}

// Run checks every 5 minutes
cron.schedule("*/5 * * * *", async () => {
  await checkYouTube();
  await checkTikTok();
});

client.login(process.env.DISCORD_TOKEN);
