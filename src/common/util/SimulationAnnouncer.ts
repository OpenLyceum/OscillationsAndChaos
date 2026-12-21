/** Screen-local announcements for simulation events that standard controls do not describe. */

import { Voicing, VoicingNode } from "scenerystack/scenery";
import { Utterance, type UtteranceOptions } from "scenerystack/utterance-queue";
import {
  GRAPH_CHANGE_ANNOUNCEMENT_DELAY,
  PARAMETER_CHANGE_ANNOUNCEMENT_DELAY,
} from "../../OscillationsAndChaosConstants.js";
import OscillationsAndChaosNamespace from "../../OscillationsAndChaosNamespace.js";

type Announcement = { pdom: Utterance; speech: Utterance };

export class SimulationAnnouncer extends VoicingNode {
  private readonly resetResponse = this.createResponse({ priority: 5 });
  private readonly stateResponse = this.createResponse({ priority: 2 });
  private readonly parameterResponse = this.createResponse({
    priority: 1,
    alertStableDelay: PARAMETER_CHANGE_ANNOUNCEMENT_DELAY,
  });
  private readonly graphResponse = this.createResponse({
    priority: 1,
    alertStableDelay: GRAPH_CHANGE_ANNOUNCEMENT_DELAY,
  });
  private readonly dragResponse = this.createResponse({ priority: 2 });

  // Voicing overwrites its utterance's alert after filtering. Keep the PDOM message independent
  // and reuse both utterances so rapid changes replace earlier values in each queue.
  private createResponse(options: UtteranceOptions): Announcement {
    const speech = new Utterance(options);
    Voicing.registerUtteranceToVoicingNode(speech, this);
    const pdom = new Utterance(options);
    this.disposeEmitter.addListener(() => {
      speech.dispose();
      pdom.dispose();
    });
    return { pdom, speech };
  }

  private announce({ pdom, speech }: Announcement, message: string, kind: "object" | "context"): void {
    pdom.alert = message;
    this.addAccessibleContextResponse(pdom);
    if (kind === "object") {
      this.voicingSpeakObjectResponse({ objectResponse: message, utterance: speech });
    } else {
      this.voicingSpeakContextResponse({ contextResponse: message, utterance: speech });
    }
  }

  public announceSimulationReset(message: string): void {
    this.announce(this.resetResponse, message, "context");
  }

  public announceSimulationState(message: string): void {
    this.announce(this.stateResponse, message, "context");
  }

  public announceParameterChange(message: string): void {
    this.announce(this.parameterResponse, message, "object");
  }

  public announceGraphChange(message: string): void {
    this.announce(this.graphResponse, message, "context");
  }

  public announceDragInteraction(message: string): void {
    this.announce(this.dragResponse, message, "object");
  }
}

OscillationsAndChaosNamespace.register("SimulationAnnouncer", SimulationAnnouncer);
