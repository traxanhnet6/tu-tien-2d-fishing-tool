#!/usr/bin/env python3
"""Patch VieNeu Nano graphs: ctx_mask bool -> float input + Cast to bool inside.

The ONNX Runtime Objective-C API (iOS) has no Bool tensor element type, so
the app cannot create bool tensors on iOS. Changing the graph input to
float (0.0/1.0) and casting to bool inside the graph keeps numerics
identical (Cast float->bool: nonzero -> true) and lets both Android and
iOS pass the mask as a float tensor.

Usage: patch_mask_float.py <in.onnx> <out.onnx>
"""
import sys

import onnx
from onnx import TensorProto, helper


def patch(in_path: str, out_path: str) -> None:
    model = onnx.load(in_path)
    graph = model.graph

    target = None
    for inp in graph.input:
        if inp.name == "ctx_mask":
            target = inp
            break
    if target is None:
        raise SystemExit(f"ctx_mask input not found in {in_path}")

    # Change declared input type bool -> float.
    target.type.tensor_type.elem_type = TensorProto.FLOAT

    # Drop stale value_info for ctx_mask so ORT re-infers it.
    kept = [vi for vi in graph.value_info if vi.name != "ctx_mask"]
    del graph.value_info[:]
    graph.value_info.extend(kept)

    # Insert Cast(float -> bool) producing ctx_mask_bool.
    cast = helper.make_node(
        "Cast", inputs=["ctx_mask"], outputs=["ctx_mask_bool"],
        name="ctx_mask_to_bool", to=TensorProto.BOOL,
    )

    # Rewire every consumer of ctx_mask to ctx_mask_bool.
    for node in graph.node:
        for i, name in enumerate(node.input):
            if name == "ctx_mask":
                node.input[i] = "ctx_mask_bool"

    graph.node.insert(0, cast)
    onnx.save(model, out_path)
    print(f"patched {in_path} -> {out_path}")


if __name__ == "__main__":
    patch(sys.argv[1], sys.argv[2])
