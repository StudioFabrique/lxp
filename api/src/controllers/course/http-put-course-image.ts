import { type Request, type Response } from "express";
import { regexNumber, serverIssue } from "../../utils/constantes.ts";
import fs from "node:fs";
import putCourseImage from "../../models/course/put-course-image.ts";

async function httpPutCourseImage(req: Request, res: Response) {
  const uploadedFile: any = req.file;
  const courseId = req.body.courseId;

  try {
    let errorMsg = "";

    if (!courseId) {
      errorMsg = "L'identifiant du cours est requis";
    }

    if (courseId && !regexNumber.test(courseId)) {
      errorMsg = "L'identifiant du cours n'est pas conforme";
    }

    if (errorMsg.length > 0) {
      const error = new Error(errorMsg);
      (error as any).statusCode(400);
      throw error;
    }
    if (uploadedFile !== undefined) {
      try {
        // Colonne binaire : les octets du fichier, pas leur forme base64.
        const image = new Uint8Array(
          await fs.promises.readFile(uploadedFile.path),
        );
        const response = await putCourseImage(+courseId, image);
        if (response) {
          await fs.promises.unlink(uploadedFile.path);
          return res.status(201).json({ message: "Image du cours mise à jour" });
        }
      } catch {
        return res
          .status(500)
          .json({ error: "Erreur lors de la lecture du fichier." });
      }
    }
  } catch (error: any) {
    return res.status(error.statusCode).json({
      message: error.statusCode !== 500 ? error.message : serverIssue,
    });
  }
}

export default httpPutCourseImage;
