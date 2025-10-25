// src/index.ts
import "dotenv/config";
import fetch from "node-fetch";

const BASE_URL = "https://api.jquants.com/v1";

// 認証APIのレスポンス型
type AuthUserResponse = {
  refreshToken: string;
};

type AuthRefreshResponse = {
  idToken: string;
  accessToken: string;
};

// idToken を取得する関数
async function getIdToken(email: string, password: string): Promise<string> {
  // 1. リフレッシュトークン取得
  console.log("=== Step1: auth_user ===");
  const res1 = await fetch(`${BASE_URL}/token/auth_user`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mailaddress: email, password }),
  });

  console.log("auth_user status:", res1.status, res1.statusText);
  if (!res1.ok) {
    const text = await res1.text();
    throw new Error(`auth_user failed: ${res1.status} ${res1.statusText} ${text}`);
  }

  const data1 = (await res1.json()) as AuthUserResponse;
  console.log("auth_user response JSON:", data1);

  const refreshToken = data1.refreshToken;
  console.log("Extracted refreshToken:", refreshToken?.slice(0, 30) + "...");

  // 2. idToken 取得
  console.log("\n=== Step2: auth_refresh ===");
  const url = `${BASE_URL}/token/auth_refresh?refreshtoken=${refreshToken}`;
  console.log("Request URL:", url);

  const res2 = await fetch(url, { method: "POST" });
  console.log("auth_refresh status:", res2.status, res2.statusText);

  const text2 = await res2.text();
  console.log("auth_refresh raw response:", text2);

  if (!res2.ok) {
    throw new Error(`auth_refresh failed: ${res2.status} ${res2.statusText} ${text2}`);
  }

  const data2 = JSON.parse(text2) as AuthRefreshResponse;
  console.log("auth_refresh parsed:", data2);

  const idToken = data2.idToken;
  console.log("Using idToken:", idToken?.slice(0, 30) + "...");

  return idToken;
}

// メイン処理
async function main() {
  const email = process.env.JQ_EMAIL;
  const password = process.env.JQ_PASSWORD;

  if (!email || !password) {
    throw new Error("環境変数 JQ_EMAIL / JQ_PASSWORD が設定されていません");
  }

  console.log("Using JQ_EMAIL:", email);

  const idToken = await getIdToken(email, password);

  // 無料プランで利用可能なエンドポイントを呼び出す
  console.log("\n=== Step3: listed/info ===");
  const res = await fetch(`${BASE_URL}/listed/info`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  console.log("listed/info status:", res.status, res.statusText);

  const text = await res.text();
  console.log("listed/info raw response:", text);

  if (!res.ok) {
    throw new Error(`listed/info failed: ${res.status} ${res.statusText} ${text}`);
  }

  const info = JSON.parse(text);
  console.log("listed/info JSON:", info);
}

main().catch((err) => {
  console.error("エラー:", err);
});
