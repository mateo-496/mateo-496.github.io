// Added at the end of the compiled engine, which the page runs as a web worker,
// so that a long search never blocks the page.
// It receives {variant, network: text} for each network, then {id, variant, request},
// and answers {id, reply}. A variant without a network uses the handwritten formula.
// With `lines` next to the request, the reply is a list of that many lines.
if (typeof WorkerGlobalScope !== "undefined") {
  const ready = createHnefatafl().then(engine => ({
    engine, players: { brandubh: new engine.brandubh(), copenhagen: new engine.copenhagen() },
  }));
  onmessage = async ({ data }) => {
    const { engine, players } = await ready, player = players[data.variant];
    if (data.network) {
      engine.FS.writeFile("/network.txt", data.network);
      player.load("/network.txt");
    } else if (data.lines) {
      const found = player.analyse(data.request, data.lines), reply = [];
      for (let i = 0; i < found.size(); i++) {
        const { win, chance, moves } = found.get(i), list = [];
        for (let k = 0; k < moves.size(); k++) list.push(moves.get(k));
        moves.delete();
        reply.push({ win, chance, moves: list });
      }
      found.delete();
      postMessage({ id: data.id, reply });
    } else {
      postMessage({ id: data.id, reply: player.think(data.request) });
    }
  };
}
