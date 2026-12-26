import { findGuide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import Photo from "./Photo";

// O rosto de quem é da equipe, ou a primeira letra do nome. O nome sempre vai escrito ao lado
export default function Face({ name }: { name: string }) {
  const guide = findGuide(name);
  return guide ? (
    <Photo className="face" src={photoUrl(guide.face, "mini")} alt="" />
  ) : (
    <span className="face" aria-hidden="true">
      {name[0]}
    </span>
  );
}
