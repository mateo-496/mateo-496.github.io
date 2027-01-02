// Makes Player callable from JavaScript. Compiled with Emscripten, see Makefile.

#include <emscripten/bind.h>

#include "player.hpp"

using namespace emscripten;

// One class per variant, because the size of the board is fixed when compiling.
template <class V>
void bind_player(const char* name) {
    class_<Player<V>>(name)
        .template constructor<>()
        .function("load", &Player<V>::load)
        .function("analyse", &Player<V>::analyse)
        .function("think", &Player<V>::think);
}

EMSCRIPTEN_BINDINGS(hnefatafl) {
    value_object<Request>("Request")
        .field("position", &Request::position)
        .field("earlier", &Request::earlier)
        .field("depth", &Request::depth)
        .field("ms", &Request::ms)
        .field("spread", &Request::spread)
        .field("use_network", &Request::use_network);
    value_object<Reply>("Reply")
        .field("from", &Reply::from)
        .field("to", &Reply::to)
        .field("depth", &Reply::depth)
        .field("positions", &Reply::positions)
        .field("win", &Reply::win)
        .field("chance", &Reply::chance);
    value_object<Line>("Line")
        .field("win", &Line::win)
        .field("chance", &Line::chance)
        .field("moves", &Line::moves);
    register_vector<int>("Moves");
    register_vector<Line>("Lines");
    bind_player<Brandubh>("brandubh");
    bind_player<Copenhagen>("copenhagen");
}
