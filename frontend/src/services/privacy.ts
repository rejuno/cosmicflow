// OS PRÓPRIOS DADOS: ver, corrigir, baixar e apagar
import { getOwn, send } from "./account";
import type { Profile } from "./types";

const PROFILE = "/v1/me/profile";
export const MY_DATA_FILE = "/v1/me/data";

export const getProfile = () => getOwn<Profile>(PROFILE);

export const saveProfile = async (data: Omit<Profile, "email">): Promise<Profile> =>
  (await send(PROFILE, data, "PUT")).json();

export const eraseAccount = async (password: string) =>
  void (await send("/v1/me/erase", { password }));
