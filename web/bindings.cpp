// Makes Player callable from JavaScript. Compiled with Emscripten, see Makefile.

#include <emscripten/bind.h>

#include "player.hpp"

EMSCRIPTEN_BINDINGS(hnefatafl) {
    using namespace emscripten;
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
        .field("chance", &Reply::chance)
        .field("lead", &Reply::lead);
    value_object<Line>("Line")
        .field("win", &Line::win)
        .field("chance", &Line::chance)
        .field("moves", &Line::moves);
    register_vector<int>("Moves");
    register_vector<Line>("Lines");
    class_<Player>("Player")
        .constructor<>()
        .function("load", &Player::load)
        .function("analyse", &Player::analyse)
        .function("think", &Player::think);
}
