// Added at the end of the compiled engine, which the page runs as a web worker,
// so that a long search never blocks the page.
// It receives {network: text} once, then {id, request}, and answers {id, reply}.
if (typeof WorkerGlobalScope !== "undefined") {
  const ready = createHnefatafl().then(engine => ({ engine, player: new engine.Player() }));
  onmessage = async ({ data }) => {
    const { engine, player } = await ready;
    if (data.network) {
      engine.FS.writeFile("/network.txt", data.network);
      player.load("/network.txt");
    } else {
      postMessage({ id: data.id, reply: player.think(data.request) });
    }
  };
}
