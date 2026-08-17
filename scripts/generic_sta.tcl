read_liberty $::env(LIB)
read_verilog $::env(NETLIST)
link_design $::env(TOP)

create_clock -name clk -period 10.0 [get_ports clk]

report_checks -path_delay max -fields {slew cap input_pins} -digits 3
report_wns
report_tns
