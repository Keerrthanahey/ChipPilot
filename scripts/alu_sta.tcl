read_liberty $::env(LIB)
read_verilog $::env(NETLIST)
link_design $::env(TOP)

create_clock -name virtual_clk -period 10.0

set_input_delay 0.0 -clock virtual_clk [get_ports {a b op}]
set_output_delay 0.0 -clock virtual_clk [get_ports y]

report_checks -from [all_inputs] -to [all_outputs] -path_delay max -fields {slew cap input_pins} -digits 3
report_wns
report_tns
