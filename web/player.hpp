#pragma once

#include <chrono>
#include <cmath>
#include <memory>
#include <optional>
#include <random>
#include <string>
#include <string_view>
#include <vector>

#include "avoid_repeats.hpp"
#include "game.hpp"
#include "nnue.hpp"
#include "search.hpp"
#include "variants.hpp"

// The engine as the web page sees it: a position goes in, a move comes out.
// It only uses the headers in engine/. A position is written as one character
// for the side to move (1 attackers, 2 defenders), then the 49 squares.

struct Request {
    std::string position;
    std::string earlier;       // the previous positions, one after the other
    int depth = 4;             // the deepest search
    double ms = 0;             // time to think, 0 for no limit
    double spread = 0;         // pick at random among moves this close to the best
    bool use_network = true;
};

struct Reply {
    int from = 0, to = 0;
    int depth = 0;             // the last depth that was finished
    int positions = 0;         // how many were judged
    int win = 0;               // 1 if the attackers can force a win, -1 the defenders
    double chance = 0.5;       // that the attackers win, between 0 and 1
    double lead = 0;           // the formula's score, compared with the start
};

class Player {
    using V = Brandubh;

    // The search takes any function that scores a board. This one only holds a
    // reference, so the weights are never copied.
    template <class Net>
    static auto on(const Net& network) {
        return [&network](const Board<V>& board) { return network.evaluate(board); };
    }

public:
    // The size of the network is only known when it is loaded, but FastNetwork
    // needs it when compiling. Add a line here for another size.
    void load(const std::string& path) {
        const Network weights = load_network(path);
        small.reset(), medium.reset(), large.reset();
        const int size = weights.layers[0].outputs;
        if (size == 64) small = std::make_unique<FastNetwork<V, 64>>(weights);
        else if (size == 128) medium = std::make_unique<FastNetwork<V, 128>>(weights);
        else if (size == 256) large = std::make_unique<FastNetwork<V, 256>>(weights);
        else throw std::runtime_error("add this network size to Player");
    }

    Reply think(const Request& request) {
        if (request.use_network) {
            if (small) return answer(request, on(*small));
            if (medium) return answer(request, on(*medium));
            if (large) return answer(request, on(*large));
        }
        return answer(request, DefaultEval{});
    }

private:
    using Clock = std::chrono::steady_clock;
    struct OutOfTime {};

    std::unique_ptr<FastNetwork<V, 64>> small;
    std::unique_ptr<FastNetwork<V, 128>> medium;
    std::unique_ptr<FastNetwork<V, 256>> large;
    std::mt19937 rng{std::random_device{}()};

    static Board<V> read(std::string_view text) {
        std::string rows;
        for (int row = 0; row < V::N; row++)
            rows += std::string(text.substr(1 + row * V::N, V::N)) + '\n';
        return parse<V>(rows + (text[0] == '1' ? "A\n" : "D\n"));
    }

    template <class Eval>
    Reply answer(const Request& request, Eval eval) {
        constexpr std::size_t LENGTH = 1 + V::N * V::N;
        Game<V> game;
        game.board = read(request.position);
        for (std::size_t i = 0; i + LENGTH <= request.earlier.size(); i += LENGTH)
            game.history.push_back(read(std::string_view(request.earlier).substr(i, LENGTH)));

        // Going back to an old position risks losing by repetition.
        std::vector<Move> moves = legal_moves(game.board);
        std::vector<Move> fresh = moves;
        std::erase_if(fresh, [&](Move move) { return goes_back(game, move); });
        if (!fresh.empty()) moves = fresh;

        Reply reply;
        const auto end = Clock::now() + std::chrono::duration<double, std::milli>(request.ms);
        auto counted = [&](const Board<V>& board) {
            if (++reply.positions % 256 == 0 && request.ms > 0 && Clock::now() >= end)
                throw OutOfTime{};
            return eval(board);
        };

        SearchResult best{moves[0], eval(game.board)};
        if (request.spread > 0) {
            best = near_best(game.board, moves, request.depth, request.spread, counted);
            reply.depth = request.depth;
        } else if (request.ms <= 0) {
            best = find_best_among(game.board, moves, request.depth, counted);
            reply.depth = request.depth;
        } else {
            try {
                for (int depth = 1; depth <= request.depth; depth++) {
                    best = find_best_among(game.board, moves, depth, counted);
                    reply.depth = depth;
                    if (std::abs(best.score) >= WIN) break;
                }
            } catch (const OutOfTime&) {
                // Keep the move of the last depth that was finished.
            }
        }

        reply.from = best.move.from;
        reply.to = best.move.to;
        if (std::abs(best.score) >= WIN) reply.win = best.score > 0 ? 1 : -1;
        reply.chance = 1 / (1 + std::exp(-best.score));  // for the network's output
        reply.lead = best.score - evaluate(parse<V>(V::START));
        return reply;
    }

    // Scores every move, so it is slower: only for shallow searches.
    template <class Eval>
    SearchResult near_best(const Board<V>& board, const std::vector<Move>& moves,
                           int depth, double spread, Eval eval) {
        const double sign = board.turn == Side::Attackers ? 1 : -1;
        std::vector<SearchResult> scored;
        double best = -INFINITY;
        for (Move move : moves) {
            const double score =
                alphabeta(play(board, move), depth - 1, -INFINITY, INFINITY, eval);
            scored.push_back({move, score});
            best = std::max(best, sign * score);
        }
        if (std::abs(best) >= WIN) spread = 0;
        std::erase_if(scored, [&](const SearchResult& s) { return sign * s.score < best - spread; });
        return scored[std::uniform_int_distribution<std::size_t>(0, scored.size() - 1)(rng)];
    }
};
