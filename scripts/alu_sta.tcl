read_liberty $::env(LIB)
read_verilog $::env(NETLIST)
link_design $::env(TOP)

create_clock -name virtual_clk -period 10.0

set_input_delay 0.0 -clock virtual_clk [get_ports {a b op}]
set_output_delay 0.0 -clock virtual_clk [get_ports y]

report_checks -from [all_inputs] -to [all_outputs] -path_delay max -fields {slew cap input_pins} -digits 3
report_wns
report_tns

# ChipPilot worst-path extraction
set worst_path [lindex [get_timing_paths -delay_type max -max_paths 1] 0]
if {$worst_path ne ""} {
    set startpoint [get_property [get_property $worst_path startpoint] full_name]
    set endpoint   [get_property [get_property $worst_path endpoint] full_name]

    set points [get_property $worst_path points]
    set last_point [lindex $points end]
    set arrival [get_property $last_point arrival]

    set required [get_property $worst_path required]
    set slack    [get_property $worst_path slack]

    puts "CHIPPILOT_WORST_PATH_STARTPOINT=$startpoint"
    puts "CHIPPILOT_WORST_PATH_ENDPOINT=$endpoint"
    puts "CHIPPILOT_WORST_PATH_ARRIVAL=$arrival"
    puts "CHIPPILOT_WORST_PATH_REQUIRED=$required"
    puts "CHIPPILOT_WORST_PATH_DELAY=$arrival"
    puts "CHIPPILOT_WORST_PATH_SLACK=$slack"
}
