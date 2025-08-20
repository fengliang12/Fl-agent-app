import { createWorkflow, createStep } from "@mastra/core/workflows";
import { translationAgent } from "../agents/translation-agent";
import { z } from "zod";

// 定义共享的schema类型
const WorkflowInputSchema = z.object({
  text: z.string().describe("要翻译或分析的文本"),
  targetLanguage: z.string().optional().describe("目标语言（可选）"),
  needLearningTips: z
    .boolean()
    .optional()
    .default(false)
    .describe("是否需要语言学习建议"),
});

export const translationWorkflow = createWorkflow({
  id: "translation-workflow",
  description: "提供文本翻译和语言学习建议的工作流",
  inputSchema: z.object({
    text: z.string().describe("要翻译或分析的文本"),
    targetLanguage: z.string().optional().describe("目标语言（可选）"),
    needLearningTips: z
      .boolean()
      .optional()
      .default(false)
      .describe("是否需要语言学习建议"),
  }),
  outputSchema: z.object({
    translatedText: z.string().describe("翻译后的文本"),
    originalLanguage: z.string().describe("原文语言"),
    learningTips: z.string().optional().describe("语言学习建议"),
  }),
});

// 定义翻译文本步骤
const translateTextStep = createStep({
  id: "translateText",
  description: "翻译文本并识别原文语言",
  inputSchema: WorkflowInputSchema,
  outputSchema: z.object({
    translatedText: z.string().describe("翻译后的文本"),
    originalLanguage: z.string().describe("原文语言"),
  }),
  execute: async ({ inputData, mastra }) => {
    const { text, targetLanguage } = inputData;
    const language = targetLanguage || "英语";

    // 获取翻译Agent
    const agent = mastra?.getAgent("translationAgent");
    if (!agent) {
      throw new Error("Translation agent not found");
    }

    try {
      // 并行执行翻译和语言识别
      const [translationResponse, languageResponse] = await Promise.all([
        agent.stream([
          {
            role: "user",
            content: `请将以下文本翻译成${language}：\n\n${text}`,
          },
        ]),
        agent.stream([
          {
            role: "user",
            content: `请识别以下文本的语言（只需回答语言名称）：\n\n${text}`,
          },
        ]),
      ]);

      // 提取翻译结果
      let translatedText = "";
      for await (const chunk of translationResponse.textStream) {
        translatedText += chunk;
      }

      // 提取原文语言
      let originalLanguage = "";
      for await (const chunk of languageResponse.textStream) {
        originalLanguage += chunk;
      }

      return {
        translatedText: translatedText.trim(),
        originalLanguage: originalLanguage.trim(),
      };
    } catch (error) {
      throw new Error(
        `Translation failed: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  },
});

const provideLearningTips = createStep({
  id: "provideLearningTips",
  description: "提供语言学习建议",
  inputSchema: z.object({
    translatedText: z.string().describe("翻译后的文本"),
    originalLanguage: z.string().describe("原文语言"),
    needLearningTips: z
      .boolean()
      .optional()
      .default(false)
      .describe("是否需要语言学习建议"),
    targetLanguage: z.string().optional().describe("目标语言（可选）"),
  }),
  outputSchema: z.object({
    translatedText: z.string().describe("翻译后的文本"),
    originalLanguage: z.string().describe("原文语言"),
    learningTips: z.string().optional().describe("语言学习建议"),
  }),
  execute: async ({ inputData, mastra }) => {
    // 直接从inputData获取翻译结果
    const { translatedText, originalLanguage } = inputData;

    // 如果用户不需要学习建议，则跳过此步骤
    if (!inputData.needLearningTips) {
      return { translatedText, originalLanguage, learningTips: undefined };
    }

    // 获取翻译Agent
    const agent = mastra?.getAgent("translationAgent");
    if (!agent) {
      throw new Error("Translation agent not found");
    }

    // 使用翻译Agent提供语言学习建议
    const language = inputData.targetLanguage || "英语";
    const tipsResponse = await agent.stream([
      {
        role: "user",
        content: `请针对以下${language}文本提供语言学习建议，包括语法、词汇和表达方式等方面：\n\n${translatedText}`,
      },
    ]);

    // 提取语言学习建议
    let learningTips = "";
    for await (const chunk of tipsResponse.textStream) {
      learningTips += chunk;
    }

    return {
      translatedText,
      originalLanguage,
      learningTips,
    };
  },
});

// 将步骤添加到工作流
translationWorkflow.then(translateTextStep).then(provideLearningTips).commit();
