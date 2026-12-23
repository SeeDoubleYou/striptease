// Saves a file. Inside a Claude Artifact, used for private previews of this
// page, plain downloads are blocked and its own save function is needed.
export async function saveFile(filename, bytes, type = "model/stl") {
  if (window.claude?.use) {
    const downloads = await window.claude.use("downloads");
    if (!downloads) throw new Error("Saving files is not available in this preview.");
    await downloads.save({ filename, data: new Blob([bytes]) });
    return;
  }
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
