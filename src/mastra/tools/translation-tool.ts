import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { deepseek, DEEPSEEK_MODELS } from "../../config/deepseek";

// 定义DeepSeek API的URL
const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";

// 翻译函数
async function translateText(
  text: string,
  targetLanguage: string
): Promise<string> {
  try {
    // 构建提示词
    const prompt = `请将以下文本翻译成${targetLanguage}，只返回翻译结果，不要包含任何解释或额外内容：\n\n${text}`;

    // 构建请求体
    const requestBody = {
      model: "deepseek-chat",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.3, // 较低的温度以获得更确定的翻译
      max_tokens: 2000,
    };

    // 发送请求到DeepSeek API
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY || ""}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`翻译API请求失败: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  } catch (error) {
    console.error("翻译过程中出错:", error);
    throw new Error(`翻译失败: ${error.message}`);
  }
}

// 创建翻译工具
export const translationTool = createTool({
  id: "translationTool",
  description: "将文本从一种语言翻译成另一种语言",
  inputSchema: z.object({
    text: z.string().describe("要翻译的文本"),
    targetLanguage: z
      .string()
      .describe("目标语言，例如：英语、中文、日语、法语等"),
  }),
  outputSchema: z.object({
    translatedText: z.string(),
  }),
  execute: async ({ context }) => {
    const translatedText = await translateText(
      context.text,
      context.targetLanguage
    );
    return { translatedText };
  },
});

// 语言学习建议函数
async function getLanguageLearningTips(
  text: string,
  language: string
): Promise<string> {
  try {
    // 构建提示词
    const prompt = `作为一名语言学习专家，请针对以下${language}文本提供3-5条学习建议，包括语法、词汇和表达方式等方面：\n\n${text}`;

    // 构建请求体
    const requestBody = {
      model: "deepseek-chat",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1000,
    };

    // 发送请求到DeepSeek API
    const response = await fetch(DEEPSEEK_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY || ""}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`语言学习API请求失败: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content.trim();
  } catch (error) {
    console.error("获取语言学习建议过程中出错:", error);
    throw new Error(`获取语言学习建议失败: ${error.message}`);
  }
}

// 创建语言学习工具
export const languageLearningTool = createTool({
  id: "languageLearningTool",
  description: "提供语言学习建议和技巧",
  inputSchema: z.object({
    text: z.string().describe("要分析的文本"),
    language: z.string().describe("文本的语言，例如：英语、中文、日语、法语等"),
  }),
  outputSchema: z.object({
    tips: z.string(),
  }),
  execute: async ({ context }) => {
    const tips = await getLanguageLearningTips(context.text, context.language);
    return { tips };
  },
});
