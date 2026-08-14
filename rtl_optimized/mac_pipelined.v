module mac_pipelined (
    input         clk,
    input  [15:0] a,
    input  [15:0] b,
    input  [15:0] c,
    input  [15:0] d,
    input  [15:0] e,
    output reg [33:0] y
);

reg [31:0] prod1;
reg [31:0] prod2;
reg [15:0] e_reg;

always @(posedge clk) begin
    prod1 <= a * b;
    prod2 <= c * d;
    e_reg <= e;

    y <= prod1 + prod2 + e_reg;
end

endmodule
