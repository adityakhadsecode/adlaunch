import { prisma } from "@/lib/db";

export interface MetaCampaignParams {
  name: string;
  objective: string;
  status?: "ACTIVE" | "PAUSED";
}

export interface MetaAdSetParams {
  campaignId: string;
  name: string;
  budgetType: "DAILY" | "LIFETIME";
  budgetAmount: number;
  targeting: any;
  placements: string[];
  pixelId?: string;
  attributionWindow?: string;
}

export interface MetaCreativeParams {
  name: string;
  imageHash?: string;
  videoUrl?: string;
  primaryText: string;
  headline: string;
  description?: string;
  cta: string;
  destinationUrl: string;
  pageId: string;
}

export interface MetaAdParams {
  adSetId: string;
  creativeId: string;
  name: string;
}

export class MetaApiClient {
  private accessToken: string;
  private adAccountId: string;
  private isMock: boolean;

  constructor(accessToken: string, adAccountId: string) {
    this.accessToken = accessToken;
    this.adAccountId = adAccountId.replace("act_", "");
    
    // Auto-detect mock mode for offline testing
    this.isMock = 
      accessToken === "mock" || 
      accessToken.startsWith("placeholder_") || 
      process.env.MOCK_META_API === "true";
  }

  // Translates Graph API errors to human-readable strings
  private translateError(error: any): string {
    if (typeof error === "string") return error;
    
    const code = error.code || error.error_subcode;
    const msg = error.message || "";

    switch (code) {
      case 17:
      case 4:
        return "Meta rate limit exceeded. AdLaunch is slowing down uploads, please wait.";
      case 100:
        return `Invalid configuration parameter: ${msg}`;
      case 190:
        return "Facebook Access Token expired. Please reconnect your Meta Business Account in Settings.";
      case 2446079:
        return "Permissions error: Verify that your connected Meta Page is linked to your Ad Account.";
      case 1487390:
        return "Aspect ratio mismatch: Creative dimensions do not conform to selected placements spec.";
      default:
        return msg || "Unknown Facebook Graph API Error";
    }
  }

  // Delay helper for rate-limits
  private delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // API Call Wrapper with Exponential Backoff
  private async request(endpoint: string, options: RequestInit, retries = 3): Promise<any> {
    if (this.isMock) {
      console.log(`[META MOCK API] Request to ${endpoint} with options:`, options);
      return { id: `mock_meta_id_${Math.floor(Math.random() * 10000000000)}` };
    }

    const url = `https://graph.facebook.com/v19.0/${endpoint}`;
    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${this.accessToken}`,
      ...options.headers,
    };

    try {
      const response = await fetch(url, { ...options, headers });
      const data = await response.json();

      if (data.error) {
        // If rate limit error, retry after backoff
        if ((data.error.code === 17 || data.error.code === 4) && retries > 0) {
          const waitTime = (4 - retries) * 5000;
          console.warn(`Meta Rate Limit hit. Backing off for ${waitTime}ms...`);
          await this.delay(waitTime);
          return this.request(endpoint, options, retries - 1);
        }
        throw data.error;
      }

      return data;
    } catch (e: any) {
      throw new Error(this.translateError(e));
    }
  }

  // 1. Create Campaign
  async createCampaign(params: MetaCampaignParams): Promise<string> {
    const body = {
      name: params.name,
      objective: params.objective,
      status: params.status || "PAUSED",
      special_ad_categories: ["NONE"],
    };

    const res = await this.request(`act_${this.adAccountId}/campaigns`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    return res.id;
  }

  // 2. Create Ad Set
  async createAdSet(params: MetaAdSetParams): Promise<string> {
    const billingEvent = "IMPRESSIONS";
    const optimizationGoal = "OFFSITE_CONVERSIONS";

    const body: any = {
      campaign_id: params.campaignId,
      name: params.name,
      billing_event: billingEvent,
      optimization_goal: optimizationGoal,
      status: "PAUSED",
      targeting: params.targeting,
    };

    if (params.budgetType === "DAILY") {
      body.daily_budget = Math.round(params.budgetAmount * 100); // Meta expects budget in cents
    } else {
      body.lifetime_budget = Math.round(params.budgetAmount * 100);
      // Lifetime budget requires start and end times
      body.start_time = new Date().toISOString();
      body.end_time = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days default
    }

    if (params.pixelId) {
      body.promoted_object = {
        pixel_id: params.pixelId,
        custom_event_type: "PURCHASE",
      };
    }

    const res = await this.request(`act_${this.adAccountId}/adsets`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    return res.id;
  }

  // 3. Upload Image Asset
  async uploadImage(imageBuffer: Buffer, filename: string): Promise<string> {
    if (this.isMock) {
      console.log(`[META MOCK API] Uploading image: ${filename}`);
      return `mock_hash_${Math.random().toString(36).substring(7)}`;
    }

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(imageBuffer)]);
    formData.append("filename", blob, filename);

    const url = `https://graph.facebook.com/v19.0/act_${this.adAccountId}/adimages`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.accessToken}`,
      },
      body: formData,
    });

    const data = await response.json();
    if (data.error) {
      throw new Error(this.translateError(data.error));
    }

    // Images returns hashes under images[filename].hash
    const keys = Object.keys(data.images);
    return data.images[keys[0]].hash;
  }

  // 4. Create Ad Creative
  async createAdCreative(params: MetaCreativeParams): Promise<string> {
    const objectStorySpec: any = {
      page_id: params.pageId,
    };

    if (params.imageHash) {
      objectStorySpec.link_data = {
        image_hash: params.imageHash,
        link: params.destinationUrl,
        message: params.primaryText,
        name: params.headline,
        description: params.description,
        call_to_action: {
          type: params.cta,
          value: {
            link: params.destinationUrl,
          },
        },
      };
    } else if (params.videoUrl) {
      // For video ad creatives
      objectStorySpec.video_data = {
        video_id: params.videoUrl, // assumes videoUrl is actually a Meta Video ID
        message: params.primaryText,
        title: params.headline,
        image_url: "https://picsum.photos/1080/1080", // placeholder thumbnail
        call_to_action: {
          type: params.cta,
          value: {
            link: params.destinationUrl,
          },
        },
      };
    }

    const body = {
      name: params.name,
      object_story_spec: objectStorySpec,
    };

    const res = await this.request(`act_${this.adAccountId}/adcreatives`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    return res.id;
  }

  // 5. Create Ad
  async createAd(params: MetaAdParams): Promise<string> {
    const body = {
      adset_id: params.adSetId,
      creative: { creative_id: params.creativeId },
      name: params.name,
      status: "PAUSED", // Always launch in paused state for safety review
    };

    const res = await this.request(`act_${this.adAccountId}/ads`, {
      method: "POST",
      body: JSON.stringify(body),
    });

    return res.id;
  }
}
