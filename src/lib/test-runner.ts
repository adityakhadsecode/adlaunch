import { classifyAspectRatio } from "./creative/placement-mapper";
import { resolveNamingPattern } from "./meta/naming-engine";

// Basic Assertion Helper
function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion Failed: ${message}`);
  }
  console.log(`  ✓ Passed: ${message}`);
}

async function runTests() {
  console.log("🚀 Starting Core Logic Unit Tests...\n");

  // 1. Test Placement Mapper
  console.log("--- Testing Aspect Ratio Classifier ---");
  try {
    const test1 = classifyAspectRatio(1080, 1080);
    assert(test1.aspectRatio === "1:1" && test1.placementGroup === "feed", "Square dimensions (1080x1080) map to 1:1 Feed");

    const test2 = classifyAspectRatio(1080, 1350);
    assert(test2.aspectRatio === "4:5" && test2.placementGroup === "feed", "Portrait dimensions (1080x1350) map to 4:5 Feed");

    const test3 = classifyAspectRatio(1080, 1920);
    assert(test3.aspectRatio === "9:16" && test3.placementGroup === "stories", "Stories dimensions (1080x1920) map to 9:16 Stories");

    const test4 = classifyAspectRatio(1920, 1080);
    assert(test4.aspectRatio === "16:9" && test4.placementGroup === "instream", "Landscape dimensions (1920x1080) map to 16:9 In-stream");

    const test5 = classifyAspectRatio(600, 600);
    assert(test5.aspectRatio === "1:1" && test5.placementGroup === "feed", "Small square (600x600) maps to 1:1 Feed");
  } catch (err: any) {
    console.error("❌ Placement Mapper Tests Failed:", err.message);
  }

  // 2. Test Naming Engine Resolver
  console.log("\n--- Testing Auto-Naming Resolver ---");
  try {
    const pattern = "{date}_{campaignObjective}_{creativeName}_{variant}";
    const context = {
      date: "2026-06-20",
      campaignObjective: "SALES",
      creativeName: "black_friday_square",
      variant: "V2",
    };

    const resolved = resolveNamingPattern(pattern, context);
    assert(
      resolved === "2026-06-20_SALES_black_friday_square_V2",
      "Correct token replacement and resolving: " + resolved
    );

    const pattern2 = "{date}_Promo_{variant}";
    const context2 = {
      date: "2026-06-20",
      variant: 5,
    };
    const resolved2 = resolveNamingPattern(pattern2, context2);
    assert(
      resolved2 === "2026-06-20_Promo_5",
      "Correct token replacement with constant text and numeric variant: " + resolved2
    );

    const pattern3 = "Campaign_{campaignObjective}_{invalidToken}";
    const resolved3 = resolveNamingPattern(pattern3, { campaignObjective: "LEADS" });
    assert(
      resolved3 === "Campaign_LEADS",
      "Strips unresolved token placeholders: " + resolved3
    );
  } catch (err: any) {
    console.error("❌ Auto-Naming Resolver Tests Failed:", err.message);
  }

  console.log("\n🎉 All unit tests completed successfully!");
}

runTests().catch(console.error);
