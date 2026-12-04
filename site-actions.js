// Registers the studio site's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.selectServiceAction());
    actions.register(SiteActions.estimateQuoteAction());
    actions.register(SiteActions.submitBriefAction());
  }

  static readStateAction() {
    return {
      name: "get_studio_state",
      description:
        "Read the studio's real data: what it makes, the packages and their US dollar prices, the delivery rules, the languages it writes in, what it does not do, and the package currently selected on the page. Call it before answering any question about services, prices, delivery dates or limits, and again in each turn that needs them: the visitor can change the page too.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getStudioState();
  }

  static selectServiceAction() {
    return {
      name: "select_service",
      description:
        "Select one of the three packages on the page, the same way the package menu does. Use the id from website_get_studio_state. This changes the page only; it charges nothing and submits nothing. Returns the selected package and its price.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["service"],
        properties: {
          service: {
            type: "string",
            enum: ["trial", "single", "monthly"],
            description: "Package id from website_get_studio_state.",
          },
        },
      },
      execute: SiteActions.selectService,
    };
  }

  static selectService(args) {
    return App.page.selectService(args);
  }

  static estimateQuoteAction() {
    return {
      name: "estimate_quote",
      description:
        "Price a package for a delivery date without submitting anything. Call it when the visitor asks what a video would cost or whether a date works. The site refuses a date inside the two-day lead time or more than sixty days out, and says why.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          service: {
            type: "string",
            enum: ["trial", "single", "monthly"],
            description: "Package id from website_get_studio_state. Leave it out to price the package selected on the page.",
          },
          deadline: {
            type: "string",
            description: "Wanted delivery date as YYYY-MM-DD. Leave it out to use the earliest date the studio accepts.",
          },
        },
      },
      execute: SiteActions.estimateQuote,
    };
  }

  static estimateQuote(args) {
    return App.page.estimateQuote(args);
  }

  static submitBriefAction() {
    return {
      name: "submit_brief",
      description:
        "Send a brief to the studio. Collect the visitor's name, email, what the video is for, the language and the package first, and call website_get_studio_state in the same turn before this. The browser asks the visitor to confirm. The studio replies to that email with an invoice; nothing is charged on this page.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "goal"],
        properties: {
          name: {
            type: "string",
            minLength: 2,
            maxLength: 80,
            description: "The name the visitor gave for the brief.",
          },
          email: {
            type: "string",
            minLength: 5,
            maxLength: 120,
            description: "The email the studio should reply to.",
          },
          goal: {
            type: "string",
            minLength: 12,
            maxLength: 600,
            description: "What the video is for, in the visitor's words.",
          },
          language: {
            type: "string",
            enum: ["ar-eg", "en"],
            description: "ar-eg for Arabic (Egyptian), en for English. Default ar-eg.",
          },
          service: {
            type: "string",
            enum: ["trial", "single", "monthly"],
            description: "Package id from website_get_studio_state.",
          },
          deadline: {
            type: "string",
            description: "Wanted delivery date as YYYY-MM-DD.",
          },
        },
      },
      execute: SiteActions.submitBrief,
    };
  }

  static submitBrief(args) {
    return App.page.submitBrief(args);
  }
}

export const registerActions = SiteActions.registerActions;
