module deep_datapath_pipelined (
    input         clk,
    input  [31:0] a,
    input  [31:0] b,
    input  [31:0] c,
    input  [31:0] d,
    input  [31:0] e,
    input  [31:0] f,
    output reg [31:0] y
);

reg [31:0] stage1;
reg [31:0] d_reg;
reg [31:0] e_reg;
reg [31:0] f_reg;

always @(posedge clk) begin
    stage1 <= (a + b) ^ c;
    d_reg  <= d;
    e_reg  <= e;
    f_reg  <= f;

    y <= ((stage1 + d_reg) ^ e_reg) + f_reg;
end

endmodule
