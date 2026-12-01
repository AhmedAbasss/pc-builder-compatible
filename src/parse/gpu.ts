import { GPU_SPECS } from "../data/gpus";

export const gpuSpecs = (title: string) => {
  const found = GPU_SPECS.find(([re]) => re.test(title));
  return found ? { watts: found[1], recommended: found[2] } : undefined;
};
