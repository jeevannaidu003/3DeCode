"""Run the EXACT Python source shown in the lab under sys.settrace and
report how many times key lines executed. Used by tests to prove the
JS trace generator mirrors real Python execution."""
import sys, json

src_lines = json.loads(sys.argv[1])
arr = json.loads(sys.argv[2])
src = "\n".join(src_lines)
counts = {}
def tracer(frame, event, arg):
    if frame.f_code.co_filename != "<lab>":
        return tracer
    if event == "line":
        counts[frame.f_lineno] = counts.get(frame.f_lineno, 0) + 1
    return tracer
ns = {}
exec(compile(src, "<lab>", "exec"), ns)
sys.settrace(tracer)
result = ns["bubble_sort"](arr)
sys.settrace(None)
print(json.dumps({"result": result, "counts": counts}))
