module mac_original (
    input         clk,
    input  [15:0] a,
    input  [15:0] b,
    input  [15:0] c,
    input  [15:0] d,
    input  [15:0] e,
    output reg [33:0] y
);

always @(posedge clk) begin
    y <= (a * b) + (c * d) + e;
end

endmodule
