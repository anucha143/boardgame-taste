import type { LegalSection } from "@/components/legal-page";

interface LegalDocument {
  title: string;
  summary: string;
  sections: LegalSection[];
}

export function getLegalDocuments() {
  return {
    terms: {
      title: "Terms of Community",
      summary:
        "The rules that keep BoardgameTaste a safe, friendly, non-commercial place to share your board game identity.",
      sections: [
        {
          title: "Using the service",
          paragraphs: [
            "BoardgameTaste is a general-audience service intended for people aged 13 and older. If the law where you live requires permission from a parent or guardian, use the service only with that permission. Use an account you control and take responsibility for what you publish. Do not use the service for advertising, commercial solicitation, deception, or harassment.",
          ],
        },
        {
          title: "Content and safety",
          paragraphs: [
            "You keep ownership of the text, images, and play data you create, while allowing the service to process it only as needed for the features you request. We may hide or remove content that breaks these rules to protect the community.",
          ],
          bullets: [
            "Do not expose another person’s private information.",
            "Do not harass, promote hate, or impersonate others.",
            "Do not post spam, phishing, malware, or dangerous links.",
          ],
        },
        {
          title: "Third-party data",
          paragraphs: [
            "Some game metadata comes from BoardGameGeek and remains subject to its applicable terms. BoardgameTaste is an independent project and is not endorsed by BoardGameGeek.",
          ],
        },
        {
          title: "Changes and termination",
          paragraphs: [
            "We may adapt the service or these terms when laws, source policies, or community risks change. Where practical, material changes will be announced before they take effect.",
          ],
        },
      ],
    },
    privacy: {
      title: "Privacy Notice",
      summary:
        "We collect only what is needed, give you control over what is public, and never sell your personal information.",
      sections: [
        {
          title: "Information we use",
          paragraphs: [
            "Account information includes email and sign-in identifiers. Profile information includes display name, preferences, and visibility choices. Activity information includes your game library, play history, and feedback you choose to provide.",
          ],
          bullets: [
            "Diagnostic records do not include passwords, private notes, or full contact details.",
            "BGG source data stays separate from user-created information.",
            "We use limited activity information to improve reliability without recording private content.",
          ],
        },
        {
          title: "Young players",
          paragraphs: [
            "Profiles start private and exact location is never requested. If you are under the age of legal majority where you live, avoid publishing contact details or information that could identify your home, school, or daily routine. A parent or guardian may contact the operator about access to or deletion of a young person’s information.",
          ],
        },
        {
          title: "Why we use it",
          paragraphs: [
            "We use information to authenticate you, provide requested features, secure the service, prevent abuse, and improve reliability. We do not use BGG data or private user data to train AI models.",
          ],
        },
        {
          title: "What others can see",
          paragraphs: [
            "Profiles start private. Public or Unlisted visibility requires your clear choice. Unlisted means anyone with the link can open it; it is not private. Personal notes, detailed results, and participant names never enter the public projection.",
          ],
        },
        {
          title: "Retention and your rights",
          paragraphs: [
            "You can download or correct your information, or permanently delete your account. Permanent deletion removes your sign-in account, profile, saved games, plays, and uploaded images. Limited safety records may be kept without information that identifies your account, and backups expire on their normal retention cycle.",
          ],
        },
        {
          title: "Providers and contact",
          paragraphs: [
            "We use service providers only where needed to run BoardgameTaste, store information securely, and identify errors. Privacy questions can be sent through the support channel listed on BoardgameTaste.",
          ],
        },
      ],
    },
    guidelines: {
      title: "Community Guidelines",
      summary:
        "Talk about games freely, while always respecting the people around the table.",
      sections: [
        {
          title: "Welcome every experience level",
          paragraphs: [
            "Explain patiently, avoid gatekeeping, and never use taste or experience to diminish another person.",
          ],
        },
        {
          title: "Not allowed",
          paragraphs: [
            "Harassment, hate, sexual exploitation, threats, impersonation, disclosure of private information, spam, phishing, and intellectual-property abuse are not allowed.",
          ],
        },
        {
          title: "Reporting and enforcement",
          paragraphs: [
            "Reports receive a reference. Moderators may warn, hide content, limit features, suspend, or remove an account in proportion to severity and history. Material actions are audited and can be appealed.",
          ],
        },
      ],
    },
    sources: {
      title: "Game data and attribution",
      summary:
        "We keep BoardGameGeek source data separate from your information and show attribution wherever it is relevant.",
      sections: [
        {
          title: "BoardGameGeek",
          paragraphs: [
            "Game names, publication years, images, player counts, times, mechanics, categories, and ratings may come from BoardGameGeek. We show Powered by BGG and link to the original game page. BoardgameTaste is not affiliated with, endorsed by, or sponsored by BoardGameGeek.",
          ],
        },
        {
          title: "Independence",
          paragraphs: [
            "BoardgameTaste is an independent, non-commercial community project. It is not a BoardGameGeek product and is not endorsed by BoardGameGeek. There are no ads, affiliate links, payments, or AI training on BGG data.",
          ],
        },
        {
          title: "When game information is unavailable",
          paragraphs: [
            "Previously loaded game information may remain available if BoardGameGeek cannot be reached. BoardgameTaste shows when that information may be out of date, while your saved games and play history remain available.",
          ],
        },
      ],
    },
  } satisfies Record<string, LegalDocument>;
}
