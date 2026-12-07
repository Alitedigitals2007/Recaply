import type { EngineResult, WrappedCategory } from "@/lib/domain";
import { parseAIExport, UnsupportedExportError } from "./parse-ai";
import { computeAIMetrics } from "./metrics-ai";
import { analyzeTikTok } from "./parse-tiktok";
import { analyzeInstagram } from "./parse-instagram";
import { analyzeWhatsApp } from "./parse-whatsapp";
import { analyzeFinancial } from "./parse-financial";
import { analyzeMyYear } from "./parse-my-year";
import { analyzeAIText } from "./parse-ai-text";

export type AnalyzeInput = {
  category: WrappedCategory;
  year: number;
  files?: { name: string; data: Buffer }[];
  texts?: { text: string; date?: string | number | Date | null }[];
  questionnaire?: Record<string, unknown>;
};

export type AnalyzeOutput = {
  engine: EngineResult;
  samples: string[];
  recordsAnalyzed: number;
};

export async function analyzeSource(input: AnalyzeInput): Promise<AnalyzeOutput> {
  const files = input.files ?? [];
  if (input.category === "ai" && input.texts && input.texts.length) {
    const engine = analyzeAIText(input.texts, input.year);
    return {
      engine,
      samples: [],
      recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
    };
  }

  switch (input.category) {
    case "ai": {
      const parsed = parseAIExport(files);
      const { engine, promptSamples } = computeAIMetrics(parsed, input.year);

      const promptsMetric = engine.metrics.find(
        (metric) => metric.key === "ai_total_prompts",
      );
      if (Number(promptsMetric?.value ?? 0) === 0) {
        throw new UnsupportedExportError(
          `No AI conversations from ${input.year} were found in this export. Choose another year or re-export your data.`,
        );
      }

      return {
        engine,
        samples: promptSamples,
        recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
      };
    }
    case "tiktok": {
      const engine = analyzeTikTok(files, input.year);
      return {
        engine,
        samples: [],
        recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
      };
    }
    case "instagram": {
      const engine = analyzeInstagram(files, input.year);
      return {
        engine,
        samples: [],
        recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
      };
    }
    case "whatsapp": {
      const engine = analyzeWhatsApp(files, input.year);
      return {
        engine,
        samples: [],
        recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
      };
    }
    case "my-year": {
      const engine = analyzeMyYear(files, input.year);
      return {
        engine,
        samples: [],
        recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
      };
    }
    case "financial": {
      const engine = analyzeFinancial(files, input.year);
      return {
        engine,
        samples: [],
        recordsAnalyzed: engine.dataQuality.recordsAnalyzed,
      };
    }
    default:
      throw new UnsupportedExportError(
        "This category is not available yet. AI Wrapped is ready first.",
      );
  }
}
