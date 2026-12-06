declare module "confetti-js" {
  export interface ConfettiPropItem {
    type: string;
    src?: string;
    weight?: number;
  }

  export interface ConfettiOptions {
    target: string | HTMLCanvasElement;
    props?: Array<string | ConfettiPropItem>;
    max?: number;
    size?: number;
    animate?: boolean;
    clock?: number;
    rotate?: boolean;
    width?: number;
    height?: number;
    start_from_edge?: boolean;
    respawn?: boolean;
  }

  export default class ConfettiGenerator {
    constructor(options: ConfettiOptions);
    render(): void;
    clear(): void;
  }
}
