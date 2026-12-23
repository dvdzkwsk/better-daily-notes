import type createMoment from "moment";
import { moment as obsidianMoment, Notice, Plugin, type App, type TFile } from "obsidian";

// Obsidian's typings export moment as a namespace, which TypeScript won't call.
const moment = obsidianMoment as unknown as typeof createMoment;

/**
 * The part of Obsidian's core Daily notes plugin that we use. It is not in the
 * public API typings, so treat it as something that could change.
 */
interface CoreDailyNotes {
  /**
   * Finds the daily note for a date, or creates it using the folder, date
   * format, and template from the core plugin's settings. When it fails, it
   * shows its own notice and resolves to null or undefined.
   */
  getDailyNote(date: createMoment.Moment): Promise<TFile | null | undefined>;
}

interface AppWithInternalPlugins extends App {
  internalPlugins?: {
    getEnabledPluginById(id: string): Partial<CoreDailyNotes> | null;
  };
}

export default class BetterDailyNotesPlugin extends Plugin {
  onload() {
    this.addCommand({
      id: "open-yesterday",
      name: "Open yesterday's daily note",
      callback: () => this.openDailyNote(-1),
    });

    this.addCommand({
      id: "open-tomorrow",
      name: "Open tomorrow's daily note",
      callback: () => this.openDailyNote(1),
    });
  }

  /** Opens the daily note `dayOffset` days from today, creating it if needed. */
  private async openDailyNote(dayOffset: number) {
    try {
      const { internalPlugins } = this.app as AppWithInternalPlugins;
      const dailyNotes = internalPlugins?.getEnabledPluginById("daily-notes");
      if (!dailyNotes) {
        new Notice("Turn on the core Daily notes plugin to use this command.");
        return;
      }
      if (!dailyNotes.getDailyNote) {
        throw new Error("The core Daily notes plugin has no getDailyNote method");
      }

      const file = await dailyNotes.getDailyNote(moment().add(dayOffset, "days"));
      if (!file) return;

      // Same mode that the core "Open today's daily note" command uses.
      await this.app.workspace.getLeaf(false).openFile(file, { state: { mode: "source" } });
    } catch (error) {
      console.error("Better Daily Notes:", error);
      new Notice("Better Daily Notes couldn't open the daily note. See the console for details.");
    }
  }
}
