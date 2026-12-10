import { type Request, type Response } from "express";
import { validationResult } from "express-validator";
import fs from "node:fs";
import { badQuery, serverIssue } from "../../utils/constantes.ts";
import updateImage from "../../models/parcours/update-image.ts";
import sharp from "sharp";

async function httpUpdateImage(req: Request, res: Response) {
  try {
    const result = validationResult(req);
    if (!result.isEmpty()) {
      return res.status(400).json({ message: badQuery });
    }

    const uploadedFile: any = req.file;
    const parcoursId = req.body.parcoursId;

    if (uploadedFile !== undefined) {
      try {
        // Les colonnes sont binaires : une chaîne base64 y serait stockée
        // comme du texte et l'image deviendrait illisible.
        const image = new Uint8Array(
          await fs.promises.readFile(uploadedFile.path),
        );
        const thumb = new Uint8Array(
          await sharp(uploadedFile.path).resize(400, 400).toBuffer(),
        );

        const response = await updateImage(+parcoursId, image, thumb);
        if (response) {
          await fs.promises.unlink(uploadedFile.path);
          return res.status(200).json({ message: "Mise à jour réussie" });
        }
      } catch (error: any) {
        return res.status(500).json({ error: error.message });
      }
    }
  } catch (error: any) {
    let returnedError = error;
    if (error.status === 403) {
      returnedError = { ...returnedError, from: req.socket.remoteAddress };
    }
    return res
      .status(returnedError.status ?? 500)
      .json({ message: returnedError.message ?? serverIssue });
  }
}

export default httpUpdateImage;
